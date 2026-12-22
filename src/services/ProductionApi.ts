import functions from '@react-native-firebase/functions';

/**
 * Client for the rider-facing Cloud Functions, which live in
 * medz-user-app/functions/src/modules/production.
 */

export type KycDocType = 'aadhaar' | 'license';

export interface PartnerRegistration {
    name: string;
    phone: string;
    vehicleType: string;
    city: string;
    vehicleNumber?: string | null;
    licenseNumber?: string | null;
    dob?: string | null;
    emergencyContact?: string | null;
    zone?: string | null;
    shift?: string | null;
    upiId?: string | null;
}

export interface PayoutRequest {
    amount: number;
    upiId?: string | null;
    bankAccount?: string | null;
    ifsc?: string | null;
    accountHolderName?: string | null;
}

interface OrderResponse {
    success: boolean;
    orderId: string;
    status: string;
}

const call = async <T>(name: string, payload: object): Promise<T> => {
    const response = await functions().httpsCallable(`production-${name}`)(payload);
    return response.data as T;
};

export const registerPartnerOnServer = (details: PartnerRegistration) =>
    call<{ success: boolean; status: string; kycStatus: string }>('registerPartner', details);

export const startKycVerificationOnServer = (docType: KycDocType) =>
    call<{ success: boolean; sessionId: string; state: string; authUrl: string | null; message: string }>(
        'startKycVerification',
        { docType }
    );

export const submitKycReviewOnServer = (sessionId?: string | null) =>
    call<{ success: boolean; reviewId: string; status: string }>('submitKycForManualReview', {
        sessionId: sessionId ?? null,
    });

export const acceptOrderOnServer = (orderId: string) =>
    call<OrderResponse>('riderAcceptOrder', { orderId });

export const updateOrderStatusOnServer = (
    orderId: string,
    status: string,
    extraUpdates: Record<string, unknown> = {}
) => call<OrderResponse>('riderUpdateOrderStatus', { ...extraUpdates, orderId, status });

export const requestPayoutOnServer = (request: PayoutRequest) =>
    call<{ success: boolean; withdrawalId: string; status: string }>('requestPayout', request);
