export interface LoginRequest { email: string; password: string }
export interface RegistrationRequest extends LoginRequest { name: string }
export interface LoginResponse { token: string }
export interface RegisteredUser { id: number; name: string; email: string }
export interface ApiError { status: number; message: string; timestamp: string; errors: Record<string, string> }
