export interface CrystalBallEntity {
  sport: 'nba' | 'nfl' | 'football';
  entity_type: 'player' | 'team' | 'person';
  entity_id: number;
  name: string | null;
  extreme: 'high' | 'low';
  score: number;
  scout_score: number | null;
  vibe_score: number | null;
}

export interface CrystalBallReading {
  reporting_date: string | null;
  entities: CrystalBallEntity[];
}
