const API_URL = 'http://localhost:5063/api/players'

export interface Player {
  id: number
  name: string
  score: number
}

export async function getLeaderboard(): Promise<Player[]> {
  const res = await fetch(API_URL)
  return res.json()
}

export async function submitScore(name: string, score: number): Promise<Player> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, score }),
  })
  return res.json()
}
