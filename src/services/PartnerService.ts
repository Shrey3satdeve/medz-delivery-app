import firestore from '@react-native-firebase/firestore';
import database from '@react-native-firebase/database';

export type DutyMode = 'offline' | 'available' | 'pickup' | 'delivery' | 'break';

export interface PartnerLocation {
    latitude: number;
    longitude: number;
}

export interface PartnerProfile {
    name?: string;
    phone?: string;
    email?: string;
    profilePhotoUrl?: string;
    dob?: string;
    address?: string;
    city?: string;
    zone?: string;
    language?: string;
    shiftPreference?: string;
    emergencyContact?: string;
    nomineeName?: string;
    upiId?: string;
    bankAccountHolder?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    vehicleNumber?: string;
    vehicleType?: string;
    vehicleRcNumber?: string;
    insuranceExpiry?: string;
    pucExpiry?: string;
    licenseNumber?: string;
    rating?: number;
    acceptanceRate?: number;
    onTimeRate?: number;
    isOnline?: boolean;
    lastSeen?: any;
    currentLocation?: PartnerLocation | null;
    battery?: number | null;
    activeOrderId?: string | null;
    dutyMode?: DutyMode;
    kycStatus?: 'not_submitted' | 'submitted' | 'under_review' | 'verified' | 'rejected';
    kycRejectionReason?: string;
    status?: 'pending' | 'pending_review' | 'approved' | 'rejected' | 'under_review';
    createdAt?: any;
    updatedAt?: any;
}

export interface DutyStatePatch {
    isOnline?: boolean;
    currentLocation?: PartnerLocation | null;
    battery?: number | null;
    activeOrderId?: string | null;
    dutyMode?: DutyMode;
    lastSeen?: number;
}

const partnerDoc = (uid: string) => firestore().collection('partners').doc(uid);
const presenceRef = (uid: string) => database().ref(`/partner_presence/${uid}`);

const toPresencePayload = (patch: DutyStatePatch & Record<string, any>) => ({
    ...patch,
    lastSeen: patch.lastSeen ?? Date.now(),
    updatedAt: Date.now(),
});

export const subscribeToPartnerProfile = (
    uid: string,
    onUpdate: (profile: PartnerProfile | null) => void
) => {
    return partnerDoc(uid).onSnapshot(doc => {
        onUpdate(doc.exists ? (doc.data() as PartnerProfile) : null);
    }, err => console.error('Partner profile subscription error:', err));
};

export const syncPartnerDutyState = async (uid: string, patch: DutyStatePatch) => {
    const firestorePatch: Record<string, any> = {
        ...patch,
        lastSeen: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
    };

    const presencePatch = toPresencePayload(patch);

    await Promise.all([
        partnerDoc(uid).set(firestorePatch, { merge: true }),
        presenceRef(uid).update(presencePatch),
    ]);
};

export const updatePartnerProfile = async (uid: string, patch: Partial<PartnerProfile>) => {
    await partnerDoc(uid).set(
        {
            ...patch,
            updatedAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
    );
};

export const markActiveOrder = async (uid: string, orderId: string | null) => {
    await syncPartnerDutyState(uid, {
        activeOrderId: orderId,
        dutyMode: orderId ? 'delivery' : 'available',
    });
};
