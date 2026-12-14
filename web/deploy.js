const $=selector=>document.querySelector(selector);
const RPC="https://rpc.gno.land:443";
const CHAIN="gnoland-1";
let walletAddress="";
let deploymentPath="";
let deploying=false;
let deploymentSubmitted=false;

function setStatus(message,error=false){const el=$("#status");el.textContent=message;el.classList.toggle("error",error)}
function encodeBase64(value){const bytes=new TextEncoder().encode(value);let binary="";bytes.forEach(byte=>binary+=String.fromCharCode(byte));return btoa(binary)}
function decodeBase64(value){const binary=atob(value);return new TextDecoder().decode(Uint8Array.from(binary,char=>char.charCodeAt(0)))}
async function queryRealm(expression){
  const response=await fetch(RPC+"/",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"abci_query",params:{path:"vm/qeval_json",data:encodeBase64(expression)}})});
  if(!response.ok)throw new Error("Gno mainnet query failed: HTTP "+response.status);
  const body=await response.json();
  if(body.error)throw new Error(body.error.message||"RPC request failed");
  const base=body.result?.response?.ResponseBase;
  if(base?.Error)throw new Error(typeof base.Error==="string"?base.Error:(base.Error.message||JSON.stringify(base.Error)));
  if(!base?.Data)throw new Error("Realm query returned no data");
  const value=JSON.parse(decodeBase64(base.Data))?.results?.[0]?.V?.value;
  if(typeof value!=="string")throw new Error("Unexpected qeval_json response");
  return value;
}
function updateDeployButton(){$("#deployButton").disabled=!walletAddress||deploying||deploymentSubmitted}
async function connectWallet(){
  if(!window.adena){setStatus("Adena was not detected. Install and unlock the Gno wallet extension.",true);window.open("https://adena.app/","_blank","noopener");return}
  try{
    const connection=await window.adena.AddEstablish("Touchline Mainnet Deployer");
    if(connection?.status!=="success"&&connection?.type!=="ALREADY_CONNECTED")throw new Error(connection?.message||"Adena connection was not approved");
    if(connection?.code!==undefined&&connection.code!==0&&connection?.type!=="ALREADY_CONNECTED")throw new Error(connection?.message||"Adena connection was not approved");
    const account=await window.adena.GetAccount();
    if(account?.code!==0||account?.status!=="success")throw new Error(account?.message||"Adena account lookup failed");
    const activeChain=account?.data?.chainId;
    if(activeChain!==CHAIN)throw new Error("Adena is connected to "+(activeChain||"an unknown network")+". Switch Adena to Gno mainnet (gnoland-1) and reconnect.");
    walletAddress=account?.data?.address;
    if(!walletAddress||!/^g1[0-9a-z]+$/.test(walletAddress))throw new Error("Adena did not return a valid Gno address");
    deploymentPath="gno.land/r/"+walletAddress+"/fantasy";
    $("#walletAddress").textContent=walletAddress;
    $("#realmPath").textContent=deploymentPath;
    const networkResponse=await fetch(RPC+"/status");
    if(!networkResponse.ok)throw new Error("Could not reach Gno mainnet RPC");
    const networkBody=await networkResponse.json();
    const networkId=networkBody?.result?.node_info?.network;
    if(networkId!==CHAIN)throw new Error("RPC network mismatch. Expected "+CHAIN+", received "+(networkId||"unknown"));
    setStatus("Connected to the intended deployer wallet on gnoland-1. Checking for an existing realm…");
    try{
      const [existingAdmin,existingStatus]=await Promise.all([
        queryRealm(deploymentPath+".GetAdminSummary()"),
        queryRealm(deploymentPath+".GetMatchweekStatus()")
      ]);
      if(existingAdmin===walletAddress){
        deploymentSubmitted=true;
        $("#verification").hidden=false;
        $("#verification").textContent="Existing Gno mainnet deployment verified\nAdmin: "+existingAdmin+"\nRealm: "+deploymentPath+"\nState: "+existingStatus;
        setStatus("This wallet already owns the Touchline mainnet realm. Deployment is disabled.");
      }else if(existingAdmin){
        deploymentSubmitted=true;
        setStatus("This mainnet realm path is already initialized by a different admin ("+existingAdmin+"). Do not attempt another deployment.",true);
      }else{
        setStatus("No existing Touchline realm was found at this wallet path. Review the permanent-admin warning and deploy to Gno mainnet.");
      }
    }catch(_error){
      setStatus("Connected. No readable Touchline realm was found at this wallet path. Confirm the address and mainnet network before deploying.");
    }
    updateDeployButton();
  }catch(error){setStatus(error.message||"Wallet connection failed",true)}
}
function assertExecuted(result){
  if(result?.code!==0||result?.status!=="success")throw new Error(result?.message||"Adena transaction failed");
  if(result?.type==="TRANSACTION_BROADCAST_SUCCESS"||!result?.data?.deliverTx){
    deploymentSubmitted=true;updateDeployButton();
    const hash=result?.data?.hash?" Tx: "+result.data.hash:"";
    throw new Error("Adena broadcast the mainnet deployment, but execution is not confirmed. Check the transaction before retrying."+hash);
  }
  return result;
}
async function deployRealm(){
  if(!walletAddress||deploying)return;
  if(!window.TOUCHLINE_DEPLOY_PACKAGE?.files?.length)return setStatus("Deployment source bundle is missing.",true);
  if(!confirm("MAINNET DEPLOYMENT: publish Touchline to gnoland-1 using "+walletAddress+" as permanent admin? This realm namespace cannot be redeployed. Ensure this wallet has sufficient GNOT for gas and package storage."))return;
  deploying=true;updateDeployButton();setStatus("Waiting for your Adena mainnet approval…");
  try{
    const result=assertExecuted(await window.adena.DoContract({
      messages:[{type:"/vm.m_addpkg",value:{
        creator:walletAddress,
        send:"",
        max_deposit:"",
        package:{name:window.TOUCHLINE_DEPLOY_PACKAGE.name,path:deploymentPath,files:window.TOUCHLINE_DEPLOY_PACKAGE.files}
      }}],
      memo:"Touchline Gno mainnet realm deployment",
      networkInfo:{chainId:CHAIN,rpcUrl:RPC}
    }));
    deploymentSubmitted=true;updateDeployButton();
    setStatus("Mainnet deployment transaction executed. Verifying realm ownership and initial state…");
    const [admin,status]=await Promise.all([
      queryRealm(deploymentPath+".GetAdminSummary()"),
      queryRealm(deploymentPath+".GetMatchweekStatus()")
    ]);
    if(admin!==walletAddress)throw new Error("Deployed realm admin mismatch. Expected "+walletAddress+", got "+admin);
    if(status!=="OPEN")throw new Error("Realm deployed, but initial matchweek status is "+status);
    $("#verification").hidden=false;
    $("#verification").textContent="GNO MAINNET DEPLOYMENT VERIFIED\nChain: "+CHAIN+"\nAdmin: "+admin+"\nRealm: "+deploymentPath+"\nInitial state: "+status+"\nTransaction: "+(result?.data?.hash||"confirmed");
    setStatus("Realm deployed and verified on Gno mainnet. The manager frontend remains safely disabled until its mainnet configuration and live lifecycle checks are completed.");
    $("#deployButton").disabled=true;
  }catch(error){setStatus(error.message||"Mainnet deployment failed",true)}
  finally{deploying=false;updateDeployButton()}
}
$("#connectButton").addEventListener("click",connectWallet);
$("#deployButton").addEventListener("click",deployRealm);
