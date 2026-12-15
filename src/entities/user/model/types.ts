export interface UserDto {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SessionDto {
  id: string;
  userId: string;
  expiresAt: string;
  createdAt?: string;
  updatedAt?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuthSession {
  session: SessionDto;
  user: UserDto;
}

export interface AuthResponse {
  user: UserDto;
  redirect?: boolean;
}
