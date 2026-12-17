export interface PublicSettings {
  readonly id: string | null;
  readonly allowForRegistering: boolean;
  readonly allowForProfilePictureChange: boolean;
  readonly allowDarkMode: boolean;
  readonly allowPwa?: boolean;
  readonly requireEmailVerification?: boolean;
  readonly maintenanceMode?: boolean;
  readonly announcementsEnabled?: boolean;
}
