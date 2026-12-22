# Medz Delivery App

The delivery partner app for Medz, a healthcare platform for ordering medicines and booking lab tests. Partners use it to accept orders, share their live location and track earnings.

Customer app: [medz-user-app](https://github.com/Shrey3satdeve/medz-user-app)

## Features

- Partner registration, KYC and approval status
- Live list of available orders, with pickup and drop distances
- Order status updates from pickup to delivery
- Background location tracking during a delivery
- Earnings history, wallet and withdrawal requests
- Language selection

## Tech stack

React Native 0.73, Expo SDK 50, TypeScript, React Navigation, Firebase (Authentication, Firestore, Realtime Database, Cloud Functions), React Native Maps, Expo Location and Task Manager, Jest.

## Project structure

```
src/
├── components/    Shared UI, such as the incoming order popup
├── navigation/    Stack and tab navigators
├── screens/       Registration, KYC, orders, earnings and profile
└── services/      Orders, wallet, tracking and translations
hooks/             Location tracking hook
__tests__/         Unit tests for order and wallet logic
```

## Tests

```bash
npm ci
npm test
```

The tests cover distance calculation, order filtering, partner approval routing, status timestamps and wallet transactions.

## Run locally

You need Node.js 20, Android Studio, and a Firebase project with your own `google-services.json`.

```bash
git clone https://github.com/Shrey3satdeve/medz-delivery-app.git
cd medz-delivery-app
npm install
npx expo run:android
```

> **Known issue:** `src/services/ProductionApi.ts`, which calls the backend, is not in this repository yet. The app will not build until it is added. The tests run without it.
