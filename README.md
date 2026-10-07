# Netra

> **AI-powered indoor navigation and AR wayfinding system for Symbiosis Institute of Technology (SIT), Pune.**

Netra is a mobile indoor navigation application designed to help students, faculty, and visitors navigate the SIT building using a combination of:

- React Native mobile UI
- 2D indoor maps
- A* pathfinding
- Computer-vision-based localization
- YOLO-based visual landmark detection
- OCR-based text/sign recognition
- FastAPI backend
- Unity-based AR navigation
- ARCore / AR Foundation
- Firebase Authentication and Firestore

The goal is to provide a navigation experience similar to Google Maps, but specifically designed for complex indoor environments where GPS is unreliable.

---

# Project Status

**Current Phase:** Frontend Foundation + Navigation Prototype

The React Native frontend foundation is substantially implemented. Authentication, Firebase integration, application navigation, onboarding, local map data architecture, search, A* routing foundations, and major screens are in place.

The project is now moving toward:

1. Real SIT Floor 4 digitization
2. Backend integration
3. Localization
4. Unity AR integration
5. End-to-end indoor navigation

---

# Project Objective

Netra aims to solve indoor navigation problems inside the SIT building.

The SIT building contains multiple wings:

- Wing A
- Wing B
- Wing C
- Wing D
- Wing E

Each wing contains different facilities including:

- Classrooms
- Laboratories
- Faculty rooms
- Staff rooms
- Washrooms
- Corridors
- Staircases
- Lifts
- Entrances
- Exits
- Other facilities

The initial implementation focuses on **Floor 4**, particularly the CSE area.

The system will eventually expand to the complete SIT building.

---

# Core User Experience

The intended navigation experience combines two views.

## 70% — AR Navigation

The main portion of the navigation screen will display the live camera feed with Unity AR overlays.

The AR experience will include:

- Direction arrows
- Floor-level navigation paths
- 3D waypoints
- Destination markers
- Turn indicators
- Distance information
- Route guidance
- Arrival indication

## 30% — 2D Indoor Map

The lower portion of the screen will contain a Google Maps-like indoor map showing:

- Current position
- Destination
- Route
- Floor
- Wing
- Distance
- Navigation instructions

Conceptually:

```text
┌──────────────────────────────┐
│                              │
│        UNITY AR VIEW         │
│             70%              │
│                              │
│          ↑                   │
│         ↑↑                   │
│        ↑↑↑                   │
│                              │
│       Destination            │
│                              │
├──────────────────────────────┤
│          2D MAP              │
│             30%              │
│                              │
│    ●──────────────→ C404     │
│                              │
└──────────────────────────────┘
```

---

# System Architecture

```text
                         FIREBASE
                  Authentication + Profiles
                         │
                         │
                         ▼
                ┌───────────────────┐
                │   React Native    │
                │     Mobile App    │
                └─────────┬─────────┘
                          │
                     API / WebSocket
                          │
                          ▼
                ┌───────────────────┐
                │   FASTAPI         │
                │    BACKEND        │
                └─────────┬─────────┘
                          │
             ┌────────────┼────────────┐
             │            │            │
             ▼            ▼            ▼
        Map Service   Navigation   Localization
                          │            │
                          │       ┌────┴────┐
                          │       │         │
                          │       ▼         ▼
                          │    OpenCV     YOLO
                          │       │         │
                          │       └────┬────┘
                          │            │
                          │           OCR
                          │            │
                          │            ▼
                          │   Localization Engine
                          │            │
                          └────────────┤
                                       ▼
                                SIT Map Data
                                       │
                                       ▼
                                  Route/Position
                                       │
                                       ▼
                                   Unity 6
                                       │
                                AR Foundation
                                       │
                                    ARCore
                                       │
                                       ▼
                                  AR Navigation
```

---

# Frontend

## Technology Stack

- React Native
- Expo
- TypeScript
- Expo Router
- Zustand
- Firebase Authentication
- Cloud Firestore
- Local JSON map data
- A* pathfinding

---

# Frontend Structure

The frontend is organized around screens, reusable components, services, state stores, and structured map data.

```text
app/
├── (auth)/
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── register.tsx
│   ├── forgot-password.tsx
│   └── welcome.tsx
│
├── (onboarding)/
│   ├── _layout.tsx
│   ├── index.tsx
│   └── OnboardingSlide.tsx
│
├── (tabs)/
│   ├── _layout.tsx
│   ├── home.tsx
│   ├── map.tsx
│   ├── navigate.tsx
│   ├── history.tsx
│   └── profile.tsx
│
├── _layout.tsx
└── +not-found.tsx

src/
├── components/
│   └── ui/
├── lib/
├── services/
├── store/
├── data/
├── theme/
├── types/
└── utils/
```

---

# Authentication

Firebase Authentication is used for user authentication.

Current authentication functionality includes:

- Registration
- Login
- Logout
- Password reset
- Authentication state persistence
- Firebase authentication listener
- Firestore user profile creation
- Firestore user profile retrieval
- Firestore user profile updates

---

# SIT Email Restriction

Netra is intended specifically for the SIT ecosystem.

Registration therefore only accepts:

```text
*@sitpune.edu.in
```

Examples:

```text
student@sitpune.edu.in
faculty@sitpune.edu.in
```

Generic email providers such as:

```text
@gmail.com
@yahoo.com
@outlook.com
```

are rejected during registration.

The registration screen also displays the restriction to users.

---

# Firebase

Firebase is currently used for identity and user-related functionality.

## Firebase Responsibilities

- Authentication
- User profiles
- Firestore
- Analytics
- Crash monitoring
- Notifications
- Feedback

## User Profile

User profiles are stored using:

```text
users/{uid}
```

Example structure:

```json
{
  "uid": "firebase-user-id",
  "name": "Student Name",
  "email": "student@sitpune.edu.in",
  "photoURL": null,
  "createdAt": "...",
  "lastLoginAt": "...",
  "preferences": {}
}
```

Passwords are handled by Firebase Authentication and are **not stored in Firestore**.

---

# Firestore Security

Firestore security rules have been prepared in the project as:

```text
firestore.rules
```

The rules restrict users to their own profile documents.

**Status: Prepared, pending deployment to Firebase.**

The rules must be published to the Firebase project before they become active in production.

---

# Onboarding

A four-screen onboarding flow has been implemented.

The onboarding explains the main Netra experience.

## Screen 1 — Find Any Location

Explains that users can search for locations inside SIT.

## Screen 2 — Scan Your Surroundings

Explains the camera-based localization system.

## Screen 3 — Follow the AR Route

Explains AR-guided indoor navigation.

## Screen 4 — Allow Camera Access

Explains why camera access is required for AR and localization.

---

# Onboarding Behavior

The onboarding flow includes:

- Four slides
- Progress indicators
- Next button
- Back button
- Skip functionality
- Final "Start exploring SIT" action
- Persistent onboarding completion state

New users see onboarding after authentication.

Once onboarding is completed or skipped, it does not appear again for that user.

---

# Map Architecture

Netra does not treat the floor map as merely an image.

The navigation system requires structured spatial data.

The map system consists of:

```text
Building
   │
   ├── Floors
   │
   ├── Wings
   │
   ├── Locations
   │
   ├── Landmarks
   │
   ├── Corridors
   │
   └── Navigation Graph
```

---

# Location Types

The data model supports locations such as:

- Classroom
- Laboratory
- Faculty room
- Staff room
- Washroom
- Staircase
- Lift
- Entrance
- Exit
- Corridor
- Junction
- Cafeteria
- Library
- Auditorium
- Other facilities

---

# MapDataProvider

The frontend uses a data-provider abstraction instead of tightly coupling UI components to raw JSON files.

```text
UI
 │
 ▼
MapDataProvider
 │
 ├── LocalMapDataProvider    ← Current
 │
 └── RemoteMapDataProvider   ← Future
```

Currently, local data is used for development.

Later, the provider can retrieve synchronized data from the Netra backend without requiring major UI changes.

---

# Current Map Data

Prototype SIT data currently exists for development and testing.

It includes:

- Multiple floors
- Locations
- Landmarks
- Navigation nodes
- Navigation edges

This data is **prototype/demo data** and should not be considered the final authoritative SIT map.

The final Floor 4 map will be digitized from the detailed SIT floor plan.

---

# SIT Floor 4

Floor 4 is the first real deployment target.

Available project references include:

- SIT Floor 4 floor-plan references
- SIT CS Department VR/3D environment
- Existing SIT building references

The detailed actual Floor 4 map will be used as the source for:

- Classrooms
- Labs
- Staff rooms
- Faculty rooms
- Washrooms
- Corridors
- Stairs
- Lifts
- Other facilities
- Navigation nodes
- Navigation edges
- Landmarks

The existing VR/3D environment is treated as a visual/reference source and not as the authoritative routing database.

---

# Search

The frontend contains a location search experience.

Users will eventually be able to search for:

```text
C404
CSE Lab
Faculty Room
Washroom
Lift
Staircase
Library
etc.
```

**Status: Prototype (uses local data).**

The final implementation will connect the search UI to the FastAPI backend.

---

# Navigation

Netra uses **A\*** as the primary pathfinding algorithm.

The navigation graph consists of:

### Nodes

Examples:

- Classrooms
- Junctions
- Corridor points
- Stairs
- Lifts
- Entrances

### Edges

Edges represent walkable connections between nodes.

---

# Route Calculation

The intended navigation flow is:

```text
Select Destination
        ↓
Determine Current Position
        ↓
Calculate A* Route
        ↓
Display Route
        ↓
Start Navigation
        ↓
Track Position
        ↓
Continue / Reroute
        ↓
Arrive
```

Initially, the primary route objective is shortest path.

Future routing modes may include:

- Fastest route
- Avoid stairs
- Prefer lifts
- Accessibility-friendly routing

---

# Localization

Netra will use computer vision to determine where the user is inside the building.

The intended pipeline is:

```text
Phone Camera
      ↓
FastAPI
      ↓
OpenCV
      ↓
Frame Processing
      ↓
YOLO + OCR
      ↓
Localization Engine
      ↓
SIT Map Data
      ↓
Floor + Wing + Landmark
      ↓
React Native
```

An example localization result:

```json
{
  "floor": 4,
  "wing": "C",
  "landmark": "C403",
  "confidence": 0.94
}
```

---

# OpenCV

OpenCV is used for visual processing rather than being the localization model itself.

Potential responsibilities include:

- Frame extraction
- Frame selection
- Image resizing
- Image preprocessing
- Blur detection
- Perspective correction
- Image enhancement

The system does not necessarily need to process every camera frame.

Useful frames can be selected and processed to reduce computational cost.

---

# YOLO

A lightweight YOLO model is planned for visual landmark detection.

Potential targets include:

- Signs
- Doors
- Room identifiers
- Hallway landmarks
- Other visual references

The exact model and deployment configuration will be finalized after benchmarking against real SIT data.

---

# OCR

OCR will be used to recognize visible textual information such as:

```text
C404
CSE LAB
FACULTY ROOM
STAIRCASE
LIFT
```

OCR results will be combined with visual detections and SIT map knowledge.

---

# Localization Engine

The Localization Engine combines:

```text
OpenCV
   +
YOLO
   +
OCR
   +
SIT Map
   ↓
Location Estimate
```

The result should contain:

- Floor
- Wing
- Landmark/location
- Confidence score

The application should not silently assume a location when confidence is low.

Instead, it should allow the user to confirm or rescan.

Example:

```text
We think you're here

Floor 4
Wing C
Near C403

[ This is correct ]

[ Scan again ]
```

---

# Unity AR

Unity is responsible for the actual AR navigation experience.

Planned technology:

- Unity 6
- AR Foundation
- ARCore XR Plugin

Unity responsibilities include:

- Camera feed
- AR session
- Device tracking
- Plane/feature detection
- Anchors
- AR arrows
- Waypoints
- Destination marker
- Distance indicators
- Turn indicators
- AR route rendering
- Tracking recovery

---

# React Native ↔ Unity

React Native and Unity will communicate through a native bridge.

## React Native → Unity

```text
START_AR
SET_ROUTE
SET_DESTINATION
UPDATE_ROUTE
RECENTER
STOP_AR
```

## Unity → React Native

```text
AR_READY
POSITION_UPDATE
TRACKING_LOST
OFF_ROUTE
ARRIVED
AR_ERROR
```

---

# Continuous Navigation

During navigation:

```text
Position Update
      ↓
On Route?
   ┌──┴──┐
  YES    NO
   │      │
Continue  Reroute
   │      │
   └──┬───┘
      ↓
Continue
```

The system should detect when the user leaves the planned route and calculate a new route.

---

# Arrival

When the user reaches the destination:

```text
ARRIVED
```

The frontend will display an arrival state.

Example:

```text
✓

You've arrived

C404
Classroom · Floor 4

[ Done ]
```

Optional navigation feedback can also be collected.

---

# Error Handling

The frontend must eventually handle:

- No internet
- Backend unavailable
- Destination not found
- No route available
- Camera permission denied
- Localization failure
- Low localization confidence
- AR unavailable
- AR tracking lost
- Unity initialization failure
- Invalid navigation state

When AR is unavailable, the 2D navigation experience should remain available as a fallback.

---

# Offline Support

Offline support is planned for a later phase.

The intended architecture is:

```text
Backend
   ↓
Map Data
   ↓
Local Cache
   ↓
Mobile App
```

This would allow basic map/navigation functionality even when connectivity is temporarily unavailable.

---

# Backend

The backend will use:

- Python
- FastAPI

Responsibilities include:

- Building data
- Floor data
- Location data
- Map services
- Search
- Navigation
- A* route calculation
- Localization
- OpenCV processing
- YOLO inference
- OCR
- AR configuration
- Map versioning

---

# API Architecture

The React Native application will communicate with FastAPI through APIs and, where required, WebSockets.

```text
React Native
      │
      ├── REST API
      │
      └── WebSocket
              │
              ▼
           FastAPI
```

The final endpoint structure will be defined as backend development progresses.

---

# Current Development State

## Completed

### Frontend Foundation

- React Native
- Expo
- TypeScript
- Expo Router
- Application navigation
- Design system
- Reusable components
- State management

### Authentication

- Firebase Authentication
- Login
- Registration
- Logout
- Password reset
- Auth state listener
- Firestore user profiles

### Security

- SIT email restriction
- Firestore security rules file (pending deployment to Firebase)

### Onboarding

- Four-screen onboarding
- Progress indicators
- Skip functionality
- Back/Next navigation
- Completion state
- Auth → onboarding → application flow

### Application Screens

- Home
- Map
- Navigate
- History
- Profile

### Navigation Foundation

- Local map data
- MapDataProvider abstraction
- Location search (prototype)
- A* pathfinding foundation (prototype)
- Route preview (prototype)

---

## Currently In Progress

### Real SIT Map

The next major frontend/data milestone is replacing prototype map data with verified SIT Floor 4 data.

Tasks include:

- Digitize Floor 4
- Add real rooms
- Add labs
- Add staff/faculty rooms
- Add washrooms
- Add stairs
- Add lifts
- Add corridors
- Add landmarks
- Create coordinate system
- Build verified navigation graph

---

# Remaining Frontend Work

### 1. Real Floor 4 Map

Replace prototype map data with verified SIT data.

### 2. Real Search

Connect search to the final location dataset/backend.

### 3. Real Navigation

Connect A* routing to the verified navigation graph/backend.

### 4. Localization UI

Build the camera scanning and localization confirmation experience.

### 5. Backend Integration

Connect React Native to FastAPI.

### 6. Unity Integration

Integrate Unity AR into the React Native application.

### 7. 70/30 Navigation Screen

Implement the final:

```text
70% Unity AR
30% 2D Map
```

navigation interface.

### 8. Continuous Navigation

Implement:

- Position updates
- Tracking state
- Off-route detection
- Rerouting
- Arrival

### 9. Error States

Complete production-level error handling.

### 10. Offline Support

Implement local map caching and offline fallback.

### 11. Android Development Build

Final AR functionality requires an Expo Development Build/native Android environment rather than relying solely on Expo Go.

---

# Development Roadmap

```text
M0  Project Foundation                 ✅
M1  Design System                      ✅
M2  Firebase Authentication            ✅
M3  Onboarding + Home                 ✅
M4  Building Data Model               ✅
M5  Floor 4 Digital Map               🚧 In Progress
M6  Search                             🟡 Prototype
M7  Navigation Graph                   🟡 Prototype
M8  A* Routing                         🟡 Prototype
M9  Route Preview                      🟡 Prototype
M10 Localization Prototype             🔴 Not Started
M11 Unity AR Prototype                 🔴 Not Started
M12 React ↔ Unity Integration          🔴 Not Started
M13 Full AR Navigation                 🔴 Not Started
M14 Rerouting                          🔴 Not Started
M15 Offline Support                    🔴 Not Started
M16 History / Settings / Feedback      🟡 Partial
M17 Backend Synchronization            🔴 Not Started
M18 Full Building Expansion            🔴 Not Started
```

---

# Testing Strategy

Netra should eventually be tested at multiple levels.

## Frontend

- Authentication
- Navigation
- Search
- Map rendering
- Route display
- State management
- Error states

## Backend

- API endpoints
- Navigation
- Localization
- OCR
- YOLO
- OpenCV
- A*

## Unity

- AR tracking
- Anchors
- Route rendering
- Waypoints
- Tracking recovery
- Native bridge

## End-to-End

The final test should simulate:

```text
Register
   ↓
Login
   ↓
Onboarding
   ↓
Home
   ↓
Search destination
   ↓
Select destination
   ↓
Localization
   ↓
Confirm location
   ↓
Calculate route
   ↓
Open AR navigation
   ↓
Follow route
   ↓
Off-route / reroute
   ↓
Arrive
```

---

# Security Considerations

Netra should follow these principles:

- Firebase handles passwords
- Passwords are never stored in Firestore
- SIT email domain restriction
- Firestore user-data access restricted to the authenticated user
- Backend APIs should validate authentication/authorization
- User location data should be handled carefully
- Camera frames should not be retained unnecessarily
- Secrets must not be committed to Git
- Environment variables should be used for configuration

---

# Environment Configuration

Environment-specific values are stored through environment variables.

```text
.env          — local configuration (not committed to Git)
.env.example  — template for required variables
```

Firebase configuration is loaded from `EXPO_PUBLIC_FIREBASE_*` environment variables and should not be hardcoded into application source files.

Required variables:

```text
EXPO_PUBLIC_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_APP_ID
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID
```

---

# Development

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

For Android development:

```bash
npx expo start --android
```

AR functionality will eventually require a native development build because Unity/ARCore integration cannot be fully tested through a standard Expo Go environment.

---

# Target Platform

Primary target:

```text
Android
```

The application is being developed as a mobile application rather than a web application.

The final AR navigation experience depends on Android AR capabilities through ARCore.

---

# Project References

The project uses the following sources for the SIT environment:

- SIT building floor plans
- Detailed SIT Floor 4 map
- SIT CS Department VR/3D environment
- Structured navigation data

The detailed floor plan is the authoritative source for the final Floor 4 navigation dataset.

---

# MVP Definition

The minimum viable Netra experience is:

```text
Create Account
      ↓
Login
      ↓
Onboarding
      ↓
View SIT
      ↓
Search CSE Location
      ↓
Select Destination
      ↓
Determine Starting Position
      ↓
Calculate Route
      ↓
Display Route on 2D Map
      ↓
Launch Unity
      ↓
Open Camera
      ↓
AR Tracking
      ↓
Display AR Route
      ↓
Follow Navigation
      ↓
Reach Destination
```

---

# Long-Term Vision

The long-term goal is to transform Netra into a complete indoor spatial-navigation platform for SIT.

Future capabilities may include:

- Full SIT building coverage
- Multiple floors
- All wings
- Advanced localization
- Real-time rerouting
- Accessibility-aware routing
- Offline navigation
- Improved visual landmark recognition
- Advanced AR guidance
- Administrative map management
- Versioned building data
- Analytics
- User feedback
- Navigation history

---

# Important Development Principle

Netra should **not hardcode the application's architecture around the initial Floor 4 dataset**.

The initial Floor 4 data is only the first deployment area.

The architecture should support:

```text
Floor 4
   ↓
Entire Building
   ↓
Multiple Buildings
```

Therefore:

- UI should consume structured map data
- Navigation should consume a graph
- Localization should consume building/landmark data
- Backend should provide versioned map data
- Local and remote data providers should remain interchangeable

This allows the project to expand without rewriting the frontend.

---

# Project

**Netra**

AI-powered indoor navigation and AR wayfinding for:

**Symbiosis Institute of Technology, Pune**

Primary technologies:

```text
React Native
Expo
TypeScript
Firebase
Firestore
FastAPI
Python
OpenCV
YOLO
OCR
A*
Unity 6
AR Foundation
ARCore
```

---

## Current Priority

> **Digitize the actual SIT Floor 4 map and replace the prototype navigation dataset with verified real-world building data.**

Once that is complete, the next major phase is:

> **Backend localization + Unity AR integration.**
