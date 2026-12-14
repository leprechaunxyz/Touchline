package fantasy

import (
	"strconv"
	"strings"
)

// Primitive-string views are intended for lightweight frontend qeval clients.
func PlayerCountSummary() string {
	return strconv.Itoa(len(players))
}

func PlayerIDAt(index int) string {
	if index < 0 || index >= len(playerOrder) { panic("player index out of range") }
	return strconv.Itoa(playerOrder[index])
}

func GetMatchweekStatus() string {
	if matchweekFinalized { return "FINALIZED" }
	if matchweekLocked { return "LOCKED" }
	return "OPEN"
}

func GetPlayerSummary(id int) string {
	player, exists := players[id]
	if !exists { panic("unknown player") }
	return strconv.Itoa(player.ID) + "|" + player.Name + "|" + player.Club + "|" + string(player.Position) + "|" + strconv.Itoa(player.Price) + "|" + strconv.Itoa(player.Points)
}

func GetManagerSquadSummary(manager address) string {
	squad, exists := squads[manager]
	if !exists { return "NONE" }
	ids := make([]string, len(squad.PlayerIDs))
	for i, id := range squad.PlayerIDs { ids[i] = strconv.Itoa(id) }
	return strings.Join(ids, ",") + "|" + strconv.Itoa(squad.Score)
}

func GetPlayerCatalogueSummary() string {
	out := ""
	for i, id := range playerOrder {
		player := players[id]
		if i > 0 { out += ";" }
		out += strconv.Itoa(player.ID) + "|" + player.Name + "|" + player.Club + "|" + string(player.Position) + "|" + strconv.Itoa(player.Price) + "|" + strconv.Itoa(player.Points)
	}
	return out
}

func GetPlayerStatsStatusSummary(id int) string {
	if _, exists := players[id]; !exists { panic("unknown player") }
	if playerStatsSet[id] { return "SET" }
	return "PENDING"
}

func GetAdminSummary() string { return string(admin) }
func GetResultsPublisherSummary() string { return string(resultsPublisher) }
func ManagerCountSummary() string { return strconv.Itoa(len(managerOrder)) }
