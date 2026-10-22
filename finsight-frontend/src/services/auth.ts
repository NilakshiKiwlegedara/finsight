import { api } from './api'
import type { LoginRequest, LoginResponse, RegisteredUser, RegistrationRequest } from '../types/auth'
export async function login(request: LoginRequest): Promise<LoginResponse> { return (await api.post<LoginResponse>('/api/auth/login', request)).data }
export async function register(request: RegistrationRequest): Promise<RegisteredUser> { return (await api.post<RegisteredUser>('/api/auth/register', request)).data }
