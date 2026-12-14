package fantasy

import (
	"strconv"
	"strings"
)

type Position string

const (
	Goalkeeper Position = "GK"
	Defender Position = "DEF"
	Midfielder Position = "MID"
	Forward Position = "FWD"
)

type Player struct {
	ID int
	Name string
	Club string
	Position Position
	Price int
	Points int
	Stats MatchStats
}

type MatchStats struct {
	Minutes int
	Goals int
	Assists int
	CleanSheets int
	Saves int
	YellowCards int
	RedCards int
	OwnGoals int
}

type Squad struct {
	Manager address
	PlayerIDs []int
	Score int
	Submitted bool
}

type Standing struct {
	Rank int
	Manager address
	Score int
}

const squadSize = 11
const squadBudget = 1000

var admin address
var resultsPublisher address
var matchweekLocked bool
var matchweekFinalized bool
var squadSubmissionStarted bool
var playerStatsSet map[int]bool
var players map[int]Player
var playerOrder []int
var squads map[address]Squad
var managerOrder []address

func init(cur realm) {
	// The package deployer becomes admin at realm creation. This avoids
	// first-caller ownership capture after the realm is publicly available.
	admin = cur.Previous().Address()
	players = make(map[int]Player)
	playerOrder = []int{}
	squads = make(map[address]Squad)
	playerStatsSet = make(map[int]bool)
}

func validCatalogueField(value string) bool {
	return value != "" && !strings.Contains(value, "|") && !strings.Contains(value, ";") && !strings.Contains(value, "\n") && !strings.Contains(value, "\r")
}

func canAdmin(caller address, directUserCall bool) bool {
	return directUserCall && admin != "" && caller == admin
}

func canPublish(caller address, directUserCall bool) bool {
	return directUserCall && ((admin != "" && caller == admin) || (resultsPublisher != "" && caller == resultsPublisher))
}

func assertAdmin(cur realm) {
	previous := cur.Previous()
	if !canAdmin(previous.Address(), previous.IsUserCall()) { panic("admin only; direct wallet call required") }
}

func assertPublisher(cur realm) {
	previous := cur.Previous()
	if !canPublish(previous.Address(), previous.IsUserCall()) { panic("publisher only; direct wallet call required") }
}

func SetResultsPublisher(cur realm, publisher address) {
	assertAdmin(cur)
	if matchweekLocked || matchweekFinalized { panic("results publisher cannot change after matchweek lock") }
	if !publisher.IsValid() { panic("valid publisher address required") }
	resultsPublisher = publisher
}

func AddPlayer(cur realm, id int, name string, club string, position Position, price int) {
	assertAdmin(cur)
	if matchweekLocked || matchweekFinalized || squadSubmissionStarted { panic("player catalogue is locked after the first squad submission") }
	if id <= 0 || !validCatalogueField(name) || !validCatalogueField(club) || price <= 0 || price > 200 { panic("invalid player data") }
	if position != Goalkeeper && position != Defender && position != Midfielder && position != Forward { panic("invalid player position") }
	if _, exists := players[id]; exists { panic("player id already exists") }
	players[id] = Player{ID:id, Name:name, Club:club, Position:position, Price:price}
	playerOrder = append(playerOrder, id)
}

func lockMatchweek() {
	if matchweekLocked || matchweekFinalized { panic("matchweek already locked") }
	if len(managerOrder) == 0 { panic("at least one squad must be submitted before lock") }
	if resultsPublisher == "" { panic("results publisher must be configured before lock") }
	if len(players) < squadSize { panic("not enough players registered") }
	matchweekLocked = true
}

func LockMatchweek(cur realm) {
	assertAdmin(cur)
	lockMatchweek()
}

func validateSquad(playerIDs []int) (int, string) {
	if matchweekLocked || matchweekFinalized { return 0, "squad submissions are closed" }
	if len(playerIDs) != squadSize { return 0, "squad must contain exactly 11 players" }
	seen := make(map[int]bool)
	budget, goalkeepers, defenders, midfielders, forwards := 0, 0, 0, 0, 0
	for _, id := range playerIDs {
		if seen[id] { return 0, "duplicate player" }
		seen[id] = true
		player, exists := players[id]
		if !exists { return 0, "unknown player id: " + strconv.Itoa(id) }
		budget += player.Price
		switch player.Position {
		case Goalkeeper: goalkeepers++
		case Defender: defenders++
		case Midfielder: midfielders++
		case Forward: forwards++
		default: return 0, "invalid player position"
		}
	}
	if budget > squadBudget { return budget, "squad exceeds 100-credit budget" }
	if goalkeepers != 1 || defenders < 3 || defenders > 5 || midfielders < 2 || midfielders > 5 || forwards < 1 || forwards > 3 { return budget, "invalid formation: use 1 GK, 3-5 DEF, 2-5 MID and 1-3 FWD" }
	return budget, ""
}

func SubmitSquad(cur realm, player1 int, player2 int, player3 int, player4 int, player5 int, player6 int, player7 int, player8 int, player9 int, player10 int, player11 int) {
	playerIDs := []int{player1,player2,player3,player4,player5,player6,player7,player8,player9,player10,player11}
	if !cur.Previous().IsUserCall() { panic("squad submission must come directly from a wallet") }
	if matchweekLocked || matchweekFinalized { panic("squad submissions are closed") }
	manager := cur.Previous().Address()
	if _, exists := squads[manager]; exists { panic("squad already submitted; edits are disabled in MVP") }
	if _, validationError := validateSquad(playerIDs); validationError != "" { panic(validationError) }
	squadSubmissionStarted = true
	copiedIDs := make([]int, len(playerIDs))
	copy(copiedIDs, playerIDs)
	squads[manager] = Squad{Manager:manager, PlayerIDs:copiedIDs, Score:0, Submitted:true}
	managerOrder = append(managerOrder, manager)
}

func calculatePoints(position Position, stats MatchStats) int {
	points := 0
	if stats.Minutes >= 1 && stats.Minutes < 60 { points++ }
	if stats.Minutes >= 60 { points += 2 }
	goalValue, cleanSheetValue := 4, 0
	if position == Goalkeeper || position == Defender { goalValue, cleanSheetValue = 6, 4 }
	if position == Midfielder { goalValue, cleanSheetValue = 5, 1 }
	points += stats.Goals*goalValue + stats.Assists*3
	if stats.Minutes >= 60 { points += stats.CleanSheets*cleanSheetValue }
	if position == Goalkeeper { points += stats.Saves/3 }
	points -= stats.YellowCards + stats.RedCards*3 + stats.OwnGoals*2
	if points < 0 { return 0 }
	return points
}

func validateStats(position Position, stats MatchStats) string {
	if stats.Minutes < 0 || stats.Minutes > 130 || stats.Goals < 0 || stats.Goals > 10 || stats.Assists < 0 || stats.Assists > 10 || stats.CleanSheets < 0 || stats.CleanSheets > 1 || stats.Saves < 0 || stats.Saves > 50 || stats.YellowCards < 0 || stats.YellowCards > 2 || stats.RedCards < 0 || stats.RedCards > 1 || stats.OwnGoals < 0 || stats.OwnGoals > 3 { return "match statistics outside permitted range" }
	if stats.Minutes == 0 && (stats.Goals > 0 || stats.Assists > 0 || stats.CleanSheets > 0 || stats.Saves > 0 || stats.YellowCards > 0 || stats.RedCards > 0 || stats.OwnGoals > 0) { return "non-appearance cannot include match events" }
	if stats.CleanSheets > 0 && stats.Minutes < 60 { return "clean sheet requires at least 60 minutes" }
	if position != Goalkeeper && stats.Saves > 0 { return "saves can only be recorded for goalkeepers" }
	return ""
}

func recordPlayerStats(playerID int, stats MatchStats) {
	if !matchweekLocked || matchweekFinalized { panic("results can only be entered after lock and before finalization") }
	if playerStatsSet[playerID] { panic("player statistics already submitted") }
	player, exists := players[playerID]
	if !exists { panic("unknown player") }
	if validationError := validateStats(player.Position, stats); validationError != "" { panic(validationError) }
	player.Stats = stats
	player.Points = calculatePoints(player.Position, stats)
	players[playerID] = player
	playerStatsSet[playerID] = true
}

func SetPlayerStats(cur realm, playerID int, stats MatchStats) {
	assertPublisher(cur)
	recordPlayerStats(playerID, stats)
}

func SetPlayerStatsRaw(cur realm, playerID int, minutes int, goals int, assists int, cleanSheets int, saves int, yellowCards int, redCards int, ownGoals int) {
	assertPublisher(cur)
	recordPlayerStats(playerID, MatchStats{
		Minutes:minutes,
		Goals:goals,
		Assists:assists,
		CleanSheets:cleanSheets,
		Saves:saves,
		YellowCards:yellowCards,
		RedCards:redCards,
		OwnGoals:ownGoals,
	})
}

func finalizeMatchweek() {
	if !matchweekLocked || matchweekFinalized { panic("matchweek is not ready to finalize") }
	for _, manager := range managerOrder {
		squad := squads[manager]
		for _, playerID := range squad.PlayerIDs { if !playerStatsSet[playerID] { panic("missing points for selected player: " + strconv.Itoa(playerID)) } }
		score := 0
		for _, playerID := range squad.PlayerIDs { score += players[playerID].Points }
		squad.Score = score
		squads[manager] = squad
	}
	matchweekFinalized = true
}

func FinalizeMatchweek(cur realm) {
	assertPublisher(cur)
	finalizeMatchweek()
}

func GetPlayer(id int) Player {
	player, exists := players[id]
	if !exists { panic("unknown player") }
	return player
}
func GetSquad(manager address) Squad {
	squad, exists := squads[manager]
	if !exists { panic("squad not found") }
	return squad
}
func PlayerCount() int { return len(players) }
func ManagerCount() int { return len(managerOrder) }
func ManagerAt(index int) address {
	if index < 0 || index >= len(managerOrder) { panic("manager index out of range") }
	return managerOrder[index]
}

func buildLeaderboard() []Standing {
	standings := make([]Standing, len(managerOrder))
	for i, manager := range managerOrder { standings[i] = Standing{Manager:manager, Score:squads[manager].Score} }
	for i := 1; i < len(standings); i++ {
		current := standings[i]
		j := i-1
		for j >= 0 && standings[j].Score < current.Score { standings[j+1] = standings[j]; j-- }
		standings[j+1] = current
	}
	for i := range standings { standings[i].Rank = i+1 }
	return standings
}
func GetStanding(rank int) Standing {
	if !matchweekFinalized { panic("leaderboard is available after finalization") }
	standings := buildLeaderboard()
	if rank < 0 || rank >= len(standings) { panic("standing rank out of range") }
	return standings[rank]
}
func GetLeaderboardSummary() string {
	if !matchweekFinalized { panic("leaderboard is available after finalization") }
	standings := buildLeaderboard()
	out := ""
	for i, standing := range standings {
		if i > 0 { out += ";" }
		out += strconv.Itoa(standing.Rank) + "|" + string(standing.Manager) + "|" + strconv.Itoa(standing.Score)
	}
	return out
}
func GetStandingSummary(rank int) string {
	standing := GetStanding(rank)
	return strconv.Itoa(standing.Rank) + "|" + string(standing.Manager) + "|" + strconv.Itoa(standing.Score)
}
func IsMatchweekLocked() bool { return matchweekLocked }
func IsMatchweekFinalized() bool { return matchweekFinalized }
func Render(path string) string {
	status := "OPEN"
	if matchweekLocked { status = "LOCKED" }
	if matchweekFinalized { status = "FINALIZED" }
	return "# Fantasy Football Competition\n\n" +
		"**Matchweek:** 1  \n" +
		"**Status:** " + status + "  \n" +
		"**Registered players:** " + strconv.Itoa(len(players)) + "  \n" +
		"**Submitted squads:** " + strconv.Itoa(len(managerOrder)) + "  \n\n" +
		"Squad rules: 11 players, 100.0-credit budget, 1 goalkeeper, 3–5 defenders, 2–5 midfielders and 1–3 forwards.\n"
}
