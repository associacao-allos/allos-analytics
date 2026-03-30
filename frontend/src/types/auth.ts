export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  role: string
  associado_id?: number
  nome?: string
}

export interface AuthUser {
  username: string
  role: string
  associado_id?: number
  nome?: string
}
