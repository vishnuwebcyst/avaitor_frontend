// Mock API layer — ready to swap for real backend fetch calls
export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  balance: number;
  kycStatus: "pending" | "approved" | "rejected" | "unsubmitted";
  referralCode: string;
};

export type Transaction = {
  id: string;
  type: "deposit" | "withdraw" | "bet" | "win";
  amount: number;
  status: "success" | "pending" | "failed";
  date: string;
  method?: string;
};

export type GameRound = {
  id: string;
  game: string;
  bet: number;
  result: "win" | "loss";
  payout: number;
  date: string;
};

const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

export const api = {
  auth: {
    async login(email: string, _password: string) {
      await delay();
      return { token: "mock-token", user: mockUser(email) };
    },
    async register(data: { name: string; email: string; phone: string }) {
      await delay();
      return { token: "mock-token", user: { ...mockUser(data.email), name: data.name, phone: data.phone } };
    },
    async sendOtp(_phone: string) { await delay(); return { ok: true }; },
    async verifyOtp(code: string) { await delay(); return { ok: code.length === 4 || code.length === 6 }; },
    async forgotPassword(_email: string) { await delay(); return { ok: true }; },
  },
  wallet: {
    async getBalance() { await delay(200); return 12480.75; },
    async deposit(amount: number, method: string) {
      await delay();
      return { id: `dep_${Date.now()}`, amount, method, status: "success" as const };
    },
    async withdraw(amount: number, method: string) {
      await delay();
      return { id: `wd_${Date.now()}`, amount, method, status: "pending" as const };
    },
  },
  transactions: {
    async list(): Promise<Transaction[]> {
      await delay(200);
      return mockTransactions;
    },
  },
  games: {
    async recentRounds(): Promise<number[]> {
      await delay(150);
      return [1.24, 2.08, 1.02, 5.62, 1.87, 3.14, 1.11, 8.90, 1.45, 2.32];
    },
    async history(): Promise<GameRound[]> {
      await delay(200);
      return mockRounds;
    },
  },
  kyc: {
    async submit(_data: unknown) { await delay(); return { status: "pending" as const }; },
    async status() { await delay(150); return { status: "pending" as const }; },
  },
};

function mockUser(email: string): User {
  return {
    id: "u_1",
    name: "Arjun Mehta",
    email,
    phone: "+91 98••••4210",
    avatar: "AM",
    balance: 12480.75,
    kycStatus: "pending",
    referralCode: "NEON4210",
  };
}

const mockTransactions: Transaction[] = [
  { id: "t1", type: "deposit", amount: 2000, status: "success", date: "2026-06-30 14:20", method: "UPI" },
  { id: "t2", type: "win", amount: 540, status: "success", date: "2026-06-30 13:04", method: "Aviator" },
  { id: "t3", type: "bet", amount: 200, status: "success", date: "2026-06-30 13:02", method: "Aviator" },
  { id: "t4", type: "withdraw", amount: 1500, status: "pending", date: "2026-06-29 21:10", method: "Bank" },
  { id: "t5", type: "deposit", amount: 500, status: "success", date: "2026-06-28 09:15", method: "UPI" },
  { id: "t6", type: "bet", amount: 100, status: "success", date: "2026-06-27 19:44", method: "Color" },
  { id: "t7", type: "win", amount: 190, status: "success", date: "2026-06-27 19:44", method: "Color" },
  { id: "t8", type: "withdraw", amount: 800, status: "failed", date: "2026-06-25 18:00", method: "UPI" },
];

const mockRounds: GameRound[] = [
  { id: "r1", game: "Aviator", bet: 200, result: "win", payout: 540, date: "13:04" },
  { id: "r2", game: "Color", bet: 100, result: "win", payout: 190, date: "12:31" },
  { id: "r3", game: "Chicken", bet: 150, result: "loss", payout: 0, date: "12:15" },
  { id: "r4", game: "Aviator", bet: 300, result: "loss", payout: 0, date: "11:58" },
  { id: "r5", game: "Color", bet: 250, result: "win", payout: 475, date: "11:20" },
  { id: "r6", game: "Aviator", bet: 100, result: "win", payout: 214, date: "10:47" },
];
