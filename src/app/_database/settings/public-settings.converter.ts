import {DocumentData, FirestoreDataConverter, QueryDocumentSnapshot, SnapshotOptions} from '@angular/fire/firestore';
import {PublicSettings} from '../../_models/settings/public-settings';

export const publicSettingsConverter: FirestoreDataConverter<PublicSettings> = {
  toFirestore(settings: PublicSettings): DocumentData {
    const {id: _id, ...dataToSave} = settings;
    return dataToSave;
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): PublicSettings {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      ...data,
      allowForRegistering: data['allowForRegistering'] ?? false,
      allowForProfilePictureChange: data['allowForProfilePictureChange'] ?? false,
      allowDarkMode: data['allowDarkMode'] ?? false,
      allowPwa: data['allowPwa'] ?? false,
      requireEmailVerification: data['requireEmailVerification'] ?? false,
      maintenanceMode: data['maintenanceMode'] ?? false,
      announcementsEnabled: data['announcementsEnabled'] ?? false
    } as PublicSettings;
  }
};
