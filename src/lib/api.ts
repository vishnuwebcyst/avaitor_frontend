export const API_BASE = (import.meta.env.VITE_API_BASE as string) || '/api';
export const STORAGE_BASE = (import.meta.env.VITE_STORAGE_BASE as string) || '';



export type User = {
  id: number;
  name: string;
  email: string;
  phone: string;
  balance: number;
  winnings_balance: number;
  kyc_status: 'unsubmitted' | 'pending' | 'approved' | 'rejected';
  kyc_data?: any;
  referral_code: string;
  referred_by?: string;
};

export type Transaction = {
  id: number;
  user_id: number;
  type: 'deposit' | 'withdraw' | 'bet' | 'win' | 'bonus' | 'referral';
  amount: number;
  status: 'pending' | 'success' | 'failed';
  method?: string;
  reference_id?: string;
  screenshot?: string;
  details?: any;
  created_at: string;
};

export type GameSetting = {
  site_name: string;
  site_logo: string;
  deposit_min: number;
  deposit_max: number;
  deposit_days: string[];
  withdrawal_days: string[];
  withdrawal_min?: number;
  withdrawal_max?: number;
  withdrawal_require_kyc?: number;
  withdrawal_deduction?: number;
  welcome_bonus: number;
  game_aviator_active: number;
  game_color_active: number;
  game_chicken_active: number;
  game_wheel_active: number;
  manual_payment_details: {
    upi_id: string;
    bank_details: string;
  };
  aviator_min_multiplier?: number;
  aviator_max_multiplier?: number;
  aviator_instant_crash_probability?: number;
  aviator_low_multiplier_probability?: number;
  aviator_mid_multiplier_probability?: number;
  game_color_mode?: 'random' | 'min_bet';
};

export type WheelSector = {
  sector_index: number;
  reward_type: 'cash' | 'bonus' | 'try_again';
  reward_value: number;
  label: string;
  color: string;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('auth_token');
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  // Set content-type only if it's not a FormData upload
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
      window.location.href = '/login';
    }
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data as T;
}

export const api = {
  getSettings() {
    return request<GameSetting>('/settings');
  },
  auth: {
    async register(data: any) {
      const res = await request<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      localStorage.setItem('auth_token', res.token);
      localStorage.setItem('auth_user', JSON.stringify(res.user));
      return res;
    },
    async login(data: any) {
      const res = await request<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      localStorage.setItem('auth_token', res.token);
      localStorage.setItem('auth_user', JSON.stringify(res.user));
      return res;
    },
    async getUser() {
      const user = await request<User>('/auth/user');
      localStorage.setItem('auth_user', JSON.stringify(user));
      return user;
    },
    async updateProfile(data: { name: string; email: string; phone: string }) {
      const user = await request<User>('/auth/profile', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      localStorage.setItem('auth_user', JSON.stringify(user));
      return user;
    },
    changePassword(data: { current_password: string; new_password: string }) {
      return request<{ ok: boolean; message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    async logout() {
      try {
        await request('/auth/logout', { method: 'POST' });
      } catch (e) {
        // Ignore
      }
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    },
    sendOtp(phone: string, email?: string) {
      return request<{ ok: boolean; otp: number; message: string }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, email })
      });
    },
    verifyOtp(phone: string, code: string) {
      return request<{ ok: boolean }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, code })
      });
    },
    forgotPassword(email: string) {
      return request<{ ok: boolean; message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
    }
  },
  wallet: {
    async getBalance() {
      const res = await request<{ balance: number; winnings_balance: number }>('/wallet/balance');
      return res;
    },
    deposit(formData: FormData) {
      return request<{ message: string; transaction: Transaction }>('/wallet/deposit', {
        method: 'POST',
        body: formData
      });
    },
    withdraw(data: { amount: number; method: string; account_details: string }) {
      return request<{ message: string; transaction: Transaction }>('/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    getTransactions() {
      return request<Transaction[]>('/wallet/transactions');
    }
  },
  kyc: {
    submit(data: { document_type: string; document_number: string; full_name: string }) {
      return request<{ status: string; user: User }>('/kyc/submit', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    status() {
      return request<{ status: string }>('/kyc/status');
    }
  },
  games: {
    // Aviator
    aviatorBet(data: { amount: number; is_auto?: boolean }) {
      return request<{ balance: number }>('/games/aviator/bet', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    aviatorCashout(data: { amount: number; multiplier: number; win_amount: number; is_auto?: boolean }) {
      return request<{ balance: number }>('/games/aviator/cashout', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    aviatorCancel() {
      return request<{ balance: number; winnings_balance: number }>('/games/aviator/cancel', {
        method: 'POST'
      });
    },
    // Chicken
    chickenBet(amount: number) {
      return request<{ balance: number }>('/games/chicken/bet', {
        method: 'POST',
        body: JSON.stringify({ amount })
      });
    },
    chickenCashout(data: { amount: number; win_amount: number; steps: number }) {
      return request<{ balance: number }>('/games/chicken/cashout', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    // Color
    colorStatus() {
      return request<{ round_number: string; time_left: number; history: string[] }>('/games/color/status');
    },
    colorBet(data: { amount: number; color: string; round_number: string }) {
      return request<{ balance: number }>('/games/color/bet', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },
    // Wheel Spin
    getWheelConfig() {
      return request<WheelSector[]>('/games/wheel/config');
    },
    spinWheel() {
      return request<{
        sector_index: number;
        label: string;
        reward_type: string;
        reward_value: number;
        balance: number;
      }>('/games/wheel/spin', {
        method: 'POST'
      });
    }
  }
};
