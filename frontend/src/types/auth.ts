export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  role: string
}

export interface AuthUser {
  username: string
  role: string
}
