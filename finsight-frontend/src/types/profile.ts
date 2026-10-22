export interface Profile { name: string; email: string }
export interface ProfileRequest { name: string }
export interface ProfileLayoutContext { profile: Profile | null; updateHeaderProfile: (profile: Profile) => void }
