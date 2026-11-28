// Other names feeds use for the clubs and leagues in follow_targets. Matching folds diacritics
// (Barça matches Barca) and keeps case. An alias that also names something else misfires, so it
// stays out: no plain "Sporting", "Racing", "Union", "Real", "City", "United", "Madrid" or "Paris".
// A missed tag is better than a wrong one.

/** Aliases for each catalog target, keyed by its exact `follow_targets.name`. */
export const ALIASES: Record<string, string[]> = {
  // Competitions
  'Premier League': ['EPL'],
  'La Liga': ['LaLiga'],
  'Champions League': ['UCL'],

  // Premier League
  Arsenal: ['Gunners'],
  'Aston Villa': ['Villa'],
  Bournemouth: ['Cherries'],
  Brighton: ['Seagulls'],
  'Coventry City': ['Coventry'],
  'Crystal Palace': ['Palace'],
  Everton: ['Toffees'],
  Fulham: ['Cottagers'],
  'Hull City': ['Hull'],
  'Ipswich Town': ['Ipswich', 'Tractor Boys'],
  'Leeds United': ['Leeds'],
  'Manchester City': ['Man City'],
  'Manchester United': ['Man Utd', 'Man United', 'Manchester Utd', 'Red Devils'],
  'Newcastle United': ['Newcastle'],
  'Nottingham Forest': ['Forest', "Nott'm Forest"],
  Sunderland: ['Black Cats'],
  'Tottenham Hotspur': ['Tottenham', 'Spurs'],

  // La Liga
  'Athletic Bilbao': ['Athletic Club', 'Bilbao'],
  'Atlético Madrid': ['Atletico', 'Atleti'],
  Barcelona: ['Barca'],
  'Celta Vigo': ['Celta'],
  'Deportivo A Coruña': ['Deportivo La Coruña', 'Depor'],
  'Racing Santander': ['Racing de Santander'],
  'Rayo Vallecano': ['Rayo'],
  'Real Betis': ['Betis'],

  // Serie A
  'Inter Milan': ['Inter', 'Internazionale'],
  Juventus: ['Juve'],
  'AC Milan': ['Milan'],

  // Bundesliga
  'Werder Bremen': ['Bremen', 'Werder'],
  'Borussia Dortmund': ['Dortmund', 'BVB'],
  'Eintracht Frankfurt': ['Frankfurt'],
  'Hamburger SV': ['HSV', 'Hamburg'],
  Köln: ['Cologne'],
  'RB Leipzig': ['Leipzig'],
  'Bayer Leverkusen': ['Leverkusen'],
  'Borussia Mönchengladbach': ['Mönchengladbach', 'Gladbach'],
  'Bayern Munich': ['Bayern'],
  'Schalke 04': ['Schalke'],

  // Ligue 1
  Lyon: ['Lyonnais'],
  'Paris Saint-Germain': ['PSG', 'Paris Saint Germain', 'Paris SG'],

  // Champions League clubs from other leagues
  'Sporting CP': ['Sporting Lisbon'],
  'Club Brugge': ['Club Bruges'],
  'PSV Eindhoven': ['PSV'],
  'Bodø/Glimt': ['Bodø Glimt'],
  'Shakhtar Donetsk': ['Shakhtar'],
  'Slavia Prague': ['Slavia Praha'],
};

/**
 * Other teams whose names start with a catalog name or alias. The tagger matches them so the
 * longer name wins, then ignores them: "Inter Miami" isn't Inter Milan.
 */
export const NOT_CLUBS: string[] = [
  'Inter Miami',
  'Atlético Mineiro',
  'Atlético Nacional',
  'Forest Green',
  // A US college; Google News carries its games.
  'Wake Forest',
  'Newcastle Jets',
  'Juve Stabia',
];
