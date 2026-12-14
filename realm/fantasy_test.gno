package fantasy

import "testing"

func resetTestState() {
	players = make(map[int]Player)
	playerOrder = []int{}
	squads = make(map[address]Squad)
	managerOrder = []address{}
	playerStatsSet = make(map[int]bool)
	resultsPublisher = ""
	matchweekLocked = false
	matchweekFinalized = false
	squadSubmissionStarted = false
}

func seedValidPlayers() {
	resetTestState()
	players[1] = Player{ID:1,Name:"Keeper",Club:"Club A",Position:Goalkeeper,Price:80}
	players[2] = Player{ID:2,Name:"Defender 1",Club:"Club A",Position:Defender,Price:80}
	players[3] = Player{ID:3,Name:"Defender 2",Club:"Club B",Position:Defender,Price:80}
	players[4] = Player{ID:4,Name:"Defender 3",Club:"Club C",Position:Defender,Price:80}
	players[5] = Player{ID:5,Name:"Midfielder 1",Club:"Club A",Position:Midfielder,Price:100}
	players[6] = Player{ID:6,Name:"Midfielder 2",Club:"Club B",Position:Midfielder,Price:100}
	players[7] = Player{ID:7,Name:"Midfielder 3",Club:"Club C",Position:Midfielder,Price:100}
	players[8] = Player{ID:8,Name:"Midfielder 4",Club:"Club D",Position:Midfielder,Price:100}
	players[9] = Player{ID:9,Name:"Forward 1",Club:"Club A",Position:Forward,Price:100}
	players[10] = Player{ID:10,Name:"Forward 2",Club:"Club B",Position:Forward,Price:100}
	players[11] = Player{ID:11,Name:"Forward 3",Club:"Club C",Position:Forward,Price:80}
	for id := 1; id <= 11; id++ { playerOrder = append(playerOrder, id) }
}

func TestValidateSquadAcceptsValidFormation(cur realm,t *testing.T) {
	seedValidPlayers()
	budget,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10,11})
	if err!="" { t.Fatalf("expected valid squad, got %s",err) }
	if budget!=1000 { t.Fatalf("expected budget 1000, got %d",budget) }
}
func TestValidateSquadRejectsDuplicatePlayer(cur realm,t *testing.T) {
	seedValidPlayers()
	_,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10,10})
	if err!="duplicate player" { t.Fatalf("expected duplicate error, got %s",err) }
}
func TestValidateSquadRejectsUnknownPlayer(cur realm,t *testing.T) {
	seedValidPlayers()
	_,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10,99})
	if err=="" { t.Fatal("expected unknown player error") }
}
func TestValidateSquadRejectsBudgetOverflow(cur realm,t *testing.T) {
	seedValidPlayers()
	player:=players[1]; player.Price=200; players[1]=player
	budget,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10,11})
	if budget<=1000 || err!="squad exceeds 100-credit budget" { t.Fatalf("expected overflow, got %d %s",budget,err) }
}
func TestValidateSquadRejectsInvalidFormation(cur realm,t *testing.T) {
	seedValidPlayers()
	players[12]=Player{ID:12,Name:"Second Keeper",Club:"Club D",Position:Goalkeeper,Price:80}
	_,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10,12})
	if err=="" { t.Fatal("expected invalid formation") }
}
func TestValidateSquadRejectsWrongRosterSize(cur realm,t *testing.T) {
	seedValidPlayers()
	_,err:=validateSquad([]int{1,2,3,4,5,6,7,8,9,10})
	if err!="squad must contain exactly 11 players" { t.Fatalf("unexpected error: %s",err) }
}
func TestScoringForGoalkeeper(cur realm,t *testing.T) {
	got:=calculatePoints(Goalkeeper,MatchStats{Minutes:90,CleanSheets:1,Saves:6,YellowCards:1})
	if got!=7 { t.Fatalf("expected 7, got %d",got) }
}
func TestScoringForForward(cur realm,t *testing.T) {
	got:=calculatePoints(Forward,MatchStats{Minutes:90,Goals:2,Assists:1,OwnGoals:1})
	if got!=11 { t.Fatalf("expected 11, got %d",got) }
}
func TestScoringClampsNegativeScore(cur realm,t *testing.T) {
	got:=calculatePoints(Midfielder,MatchStats{Minutes:10,YellowCards:2,RedCards:1,OwnGoals:3})
	if got!=0 { t.Fatalf("expected zero floor, got %d",got) }
}
func TestLeaderboardOrdersByScoreThenSubmission(cur realm,t *testing.T) {
	resetTestState()
	managerOrder=[]address{"g1alice","g1bob","g1carol"}
	squads=make(map[address]Squad)
	squads["g1alice"]=Squad{Manager:"g1alice",Score:42,Submitted:true}
	squads["g1bob"]=Squad{Manager:"g1bob",Score:51,Submitted:true}
	squads["g1carol"]=Squad{Manager:"g1carol",Score:42,Submitted:true}
	matchweekFinalized=true
	if GetLeaderboardSummary()!="1|g1bob|51;2|g1alice|42;3|g1carol|42" { t.Fatal("unexpected leaderboard summary") }
}
func TestValidateStatsRejectsOutOfRangeValues(cur realm,t *testing.T) {
	if validateStats(Forward,MatchStats{Minutes:90,Goals:11})=="" { t.Fatal("expected bounds error") }
}
func TestValidateStatsAcceptsZeroAppearanceRecord(cur realm,t *testing.T) {
	if validateStats(Forward,MatchStats{})!="" { t.Fatal("expected zero record to pass") }
}
func TestValidateStatsRejectsEventsWithoutAppearance(cur realm,t *testing.T) {
	if validateStats(Forward,MatchStats{Goals:1})=="" { t.Fatal("expected no-appearance error") }
}
func TestValidateStatsRejectsCleanSheetUnder60Minutes(cur realm,t *testing.T) {
	if validateStats(Defender,MatchStats{Minutes:59,CleanSheets:1})=="" { t.Fatal("expected clean sheet error") }
}
func TestValidateStatsRejectsOutfieldSaves(cur realm,t *testing.T) {
	if validateStats(Midfielder,MatchStats{Minutes:90,Saves:3})=="" { t.Fatal("expected saves position error") }
}
func TestScoringForMidfielder(cur realm,t *testing.T) {
	got:=calculatePoints(Midfielder,MatchStats{Minutes:90,Goals:1,Assists:1,CleanSheets:1})
	if got!=11 { t.Fatalf("expected 11, got %d",got) }
}
func TestScoringForDefender(cur realm,t *testing.T) {
	got:=calculatePoints(Defender,MatchStats{Minutes:60,Goals:1,CleanSheets:1,YellowCards:1})
	if got!=11 { t.Fatalf("expected 11, got %d",got) }
}
func TestScoringShortAppearance(cur realm,t *testing.T) {
	if calculatePoints(Forward,MatchStats{Minutes:59})!=1 { t.Fatal("expected one appearance point") }
}
func TestScoringGoalkeeperSaveRemainder(cur realm,t *testing.T) {
	if calculatePoints(Goalkeeper,MatchStats{Minutes:90,Saves:8})!=4 { t.Fatal("expected 4 points") }
}

func TestPlayerIDAtUsesCatalogueOrder(cur realm, t *testing.T) {
	resetTestState()
	playerOrder = []int{42, 7}
	if PlayerIDAt(0) != "42" || PlayerIDAt(1) != "7" {
		t.Fatal("player index did not preserve catalogue order")
	}
}

func TestCatalogueFieldRejectsReservedDelimiters(cur realm, t *testing.T) {
	if validCatalogueField("Valid Name") != true { t.Fatal("expected valid catalogue field") }
	if validCatalogueField("Name|WithPipe") { t.Fatal("pipe delimiter must be rejected") }
	if validCatalogueField("Name;WithSemicolon") { t.Fatal("row delimiter must be rejected") }
	if validCatalogueField("Name\nWithNewline") { t.Fatal("newline must be rejected") }
	if validCatalogueField("Name\rWithCarriageReturn") { t.Fatal("carriage return must be rejected") }
}

func TestPublisherAddressValidation(cur realm, t *testing.T) {
	if address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5").IsValid() != true {
		t.Fatal("expected a valid bech32 address")
	}
	if address("").IsValid() {
		t.Fatal("empty publisher address must be rejected")
	}
}

func TestPlayerStatsStatusSummary(cur realm, t *testing.T) {
	resetTestState()
	players = make(map[int]Player)
	playerStatsSet = make(map[int]bool)
	players[17] = Player{ID:17,Name:"Test Player",Club:"Club",Position:Forward,Price:100}
	if GetPlayerStatsStatusSummary(17) != "PENDING" { t.Fatal("expected pending status") }
	playerStatsSet[17] = true
	if GetPlayerStatsStatusSummary(17) != "SET" { t.Fatal("expected set status") }
}

func TestPlayerCatalogueSummaryPreservesInsertionOrder(cur realm, t *testing.T) {
	resetTestState()
	players[8] = Player{ID:8,Name:"Forward One",Club:"Club A",Position:Forward,Price:100}
	players[2] = Player{ID:2,Name:"Keeper One",Club:"Club B",Position:Goalkeeper,Price:90}
	playerOrder = []int{8, 2}
	want := "8|Forward One|Club A|FWD|100|0;2|Keeper One|Club B|GK|90|0"
	if GetPlayerCatalogueSummary() != want { t.Fatalf("unexpected catalogue summary: %s", GetPlayerCatalogueSummary()) }
}

func TestRecordPlayerStatsCalculatesAndStoresPoints(cur realm, t *testing.T) {
	resetTestState()
	matchweekLocked = true
	players[9] = Player{ID:9,Name:"Forward",Club:"Club",Position:Forward,Price:100}
	recordPlayerStats(9, MatchStats{Minutes:90,Goals:1,Assists:1})
	if players[9].Points != 9 { t.Fatalf("expected 9 points, got %d", players[9].Points) }
	if GetPlayerStatsStatusSummary(9) != "SET" { t.Fatal("expected stats status SET") }
}

func TestAdminAuthorizationPolicy(cur realm, t *testing.T) {
	resetTestState()
	admin = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	if !canAdmin(admin, true) { t.Fatal("deployer wallet should be admin") }
	if canAdmin(address("g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f"), true) { t.Fatal("other wallet must not be admin") }
	if canAdmin(admin, false) { t.Fatal("non-user caller must not be admin") }
}

func TestPublisherAuthorizationPolicy(cur realm, t *testing.T) {
	resetTestState()
	admin = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	resultsPublisher = address("g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f")
	if !canPublish(resultsPublisher, true) { t.Fatal("configured publisher should be allowed") }
	if !canPublish(admin, true) { t.Fatal("admin fallback should be allowed") }
	if canPublish(address("g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec"), true) { t.Fatal("unconfigured wallet must be rejected") }
	if canPublish(resultsPublisher, false) { t.Fatal("non-user caller must be rejected") }
}

func TestAdminGuardAcceptsDirectWalletContext(cur realm, t *testing.T) {
	resetTestState()
	admin = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	testing.SetRealm(testing.NewUserRealm(admin))
	assertAdmin(cross(cur))
}

func TestPublisherGuardAcceptsDirectPublisherContext(cur realm, t *testing.T) {
	resetTestState()
	admin = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	resultsPublisher = address("g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f")
	testing.SetRealm(testing.NewUserRealm(resultsPublisher))
	assertPublisher(cross(cur))
}

func TestPublisherGuardAcceptsDirectAdminFallbackContext(cur realm, t *testing.T) {
	resetTestState()
	admin = address("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")
	resultsPublisher = address("g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f")
	testing.SetRealm(testing.NewUserRealm(admin))
	assertPublisher(cross(cur))
}

func TestLockMatchweekTransitionsToLocked(cur realm, t *testing.T) {
	seedValidPlayers()
	resultsPublisher = address("g1fnakf9vrd6uqn8qdmp88yam4p0ngy572answ9f")
	managerOrder = []address{"g1manager"}
	lockMatchweek()
	if !matchweekLocked { t.Fatal("matchweek should be locked") }
	if _, err := validateSquad([]int{1,2,3,4,5,6,7,8,9,10,11}); err != "squad submissions are closed" {
		t.Fatal("squad validation should close after lock")
	}
}

func TestFinalizeMatchweekCalculatesManagerScore(cur realm, t *testing.T) {
	seedValidPlayers()
	matchweekLocked = true
	manager := address("g1manager")
	managerOrder = []address{manager}
	playerIDs := []int{1,2,3,4,5,6,7,8,9,10,11}
	squads[manager] = Squad{Manager:manager, PlayerIDs:playerIDs, Submitted:true}
	for id := 1; id <= 11; id++ {
		player := players[id]
		player.Points = id
		players[id] = player
		playerStatsSet[id] = true
	}
	finalizeMatchweek()
	if !matchweekFinalized { t.Fatal("matchweek should be finalized") }
	if squads[manager].Score != 66 { t.Fatalf("expected score 66, got %d", squads[manager].Score) }
	if GetLeaderboardSummary() != "1|g1manager|66" { t.Fatal("unexpected finalized leaderboard") }
}
