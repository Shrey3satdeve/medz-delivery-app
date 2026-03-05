/**
 * API Configuration for Medz Delivery App
 * Store all third-party API keys and config here for centralized access.
 */

export const DIGILOCKER_CONFIG = {
    // Sandbox / Testing Public Key provided for DigiLocker document encryption/verification
    PUBLIC_KEY: `MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAvSRxzmOOFIjhj+PUOL9F
tlCLETBtnw3JzE7WLv9YcJ7N797oPG8g0Ut4Cv/pcXhD87N56onatw2HfrAPZm2p
vpgHGSBYSroeyuwVpLd+AsgJRVk9KIP8qk7IVR7BK+8C/aEfl1FHLusVN4RboorF
us2mZcDYmZULRBn5sPOUBcMDh7xXWe6wPPlQgCiHrbbNFplkLCPGJ6ZmXg26VRp7
SRdE1/+mmNT2vQfhJbsG42EPEb+JF/o08R6KLaV1zGW4/l2AVw84xtPXHRbshDTB
4DFabeRiljFocG25YU8d07QnbHbkmHWzcFx9x6B/++PlSM96iX4AUgvw5U7bkmMo
HDpvL+UN/qLj8hu1a1zDF/K15T/GdpWk8UeWS312IbHf2D+9fBRvFdIrXVuHQYiX
unbT0Tcul+LRJSlfqnUFpc7m4v+hEiz4AyRxXf5+xcUVUl7s1vfC4tMB8ZXUtKgv
JlGyaciojRoWVh1Of5PQNVLxXr4OVxX3Ak1dCN/vak1oje6oS9kUUdORpb4ked5I
or7GDRMLmQd+EHP3u2PrqBRzckQB+MqSZKjQPgqU2f79u9U5aE85vyJLcm+QtmeN
BTXkvCz9HhRjasVmkWyHWydZJAqtUVFEJz6K19iuR+xQsph+Myik9og8a6EGqNjr
iXugWg3O+TsP0hhppn9U29kCAwEAAQ==`,

    // API Endpoints
    AUTH_URL: "https://api.digitallocker.gov.in/public/oauth2/1/authorize",
    TOKEN_URL: "https://api.digitallocker.gov.in/public/oauth2/1/token",

    // OAuth Credentials (to be filled from DigiLocker Partner Portal)
    CLIENT_ID: "YOUR_CLIENT_ID",
    CLIENT_SECRET: "YOUR_CLIENT_SECRET",
    REDIRECT_URI: "medz-delivery-app://kyc-callback",
};

export const API_KEYS = {
    DIGILOCKER_PUBLIC_KEY: DIGILOCKER_CONFIG.PUBLIC_KEY,
};
