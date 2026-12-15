# TECH CITY — Build a Smarter Future

เกมเมือง 2.5D isometric ที่เล่นได้จริงบนมือถือ สร้างด้วย Vite + React + TypeScript + Three.js (React Three Fiber) + Tailwind + Zustand พร้อม Leaderboard แบบเรียลไทม์ที่ใช้งานได้จริงในห้องเรียน (Firestore + Vercel Serverless Functions)

Live: https://tech-city-flax.vercel.app/

---

## คุณสมบัติหลัก

- **เมือง 3D ที่มีชีวิต**: ถนน สวน บ่อน้ำ คนเดินถนน รถวิ่ง อาคาร 9 ประเภท แสงอาทิตย์อุ่น ๆ เมืองจะสดใสขึ้นเมื่อผ่านภารกิจมากขึ้น (`cityLevel`)
- **4 ภารกิจตามลำดับ** พร้อนลูกศรและปุ่ม "เดินไปภารกิจถัดไป" นำทาง, จับเวลาเฉพาะช่วงเล่นภารกิจ (ไม่นับเวลาเดิน/อ่านบทสรุป)
- **เนื้อหาสุ่มทุกรอบ** จาก content bank (`src/data/`) ผ่าน seed-based `pickRun()` ที่ deterministic — เล่นซ้ำได้เรื่อย ๆ โดยเนื้อหาไม่ซ้ำรอบก่อนหน้า
- **Knowledge Codex** 40 การ์ดความรู้ ปลดล็อกเมื่อเล่นภารกิจที่เกี่ยวข้องถูกต้อง สะสมข้ามรอบการเล่น พร้อมอ้างอิงหัวข้อรายงาน
- **Leaderboard ใช้งานได้จริง**: โหมด local (localStorage) อัตโนมัติเมื่อยังไม่เชื่อม Firebase, อัปเกรดเป็นโหมด Cloud (Firestore + Vercel API) ทันทีเมื่อตั้งค่า env vars ครบ — คะแนนคำนวณซ้ำฝั่งเซิร์ฟเวอร์เสมอ ป้องกันการโกง
- **หน้าสำหรับห้องเรียน**: `/host` (สร้าง/เปิด/ปิด/ล้างห้อง ด้วย PIN) และ `/screen?room=XXXX` (จอโปรเจกเตอร์ แสดง QR code + อันดับสด)
- **เสียงที่สร้างด้วย Web Audio** ไม่ต้องใช้ไฟล์เสียง, ปุ่มปิดเสียงและ cache การตั้งค่า
- **โหมดประหยัดพลังงาน** ปรับอัตโนมัติด้วย `PerformanceMonitor` หรือสลับเองได้ในเมนูหยุดชั่วคราว

## สแต็กเทคโนโลยี

Vite · React 19 · TypeScript · Three.js / React Three Fiber / drei · Tailwind CSS v4 · Zustand · Firebase (client SDK, อ่านอย่างเดียว) · firebase-admin (Vercel Serverless Functions, เขียนอย่างเดียว) · Vitest

---

## โครงสร้างโปรเจกต์

```
api/                      Vercel Serverless Functions (Node, แยกจาก bundle ของ Vite)
  _lib/firebaseAdmin.ts    lazy-init firebase-admin จาก env vars ฝั่งเซิร์ฟเวอร์เท่านั้น
  start.ts                 POST สร้าง session + สุ่ม seed
  submit.ts                POST คำนวณคะแนนซ้ำฝั่งเซิร์ฟเวอร์ + บันทึกคะแนนดีที่สุด
  admin.ts                 POST สร้าง/เปิด/ปิด/ล้างห้อง (ต้องมี PIN)

src/
  components/
    camera/                CameraRig (orbit + follow + finale flythrough)
    character/              ผู้เล่น, การเคลื่อนที่, ลูกศรนำทาง
    environment/            ถนน พื้นดิน อาคาร คนเดินถนน รถ จุดภารกิจ
    ui/                     หน้าจอ UI ทั้งหมด (landing, HUD, ผลลัพธ์, leaderboard, codex, admin)
  data/                     content bank: buildings, cityBriefs, techPairs, crisisCases, dilemmas, knowledgeCards
  hooks/                    คีย์บอร์ด, touch-device detection
  missions/                 4 ภารกิจ + MissionShell/MissionIntro ที่ใช้ร่วมกัน
  pages/                    HostPage, ScreenPage (lazy-loaded)
  scenes/                   CityScene (3D), GameScreen (ประกอบ Canvas + HUD)
  services/                 firebase (client, lazy), leaderboardService, storageService (local), roomService (อ่านห้องแบบ public)
  store/                    gameStore.ts (Zustand store เดียวคุมทั้งเกม)
  systems/                  pure logic: scoring, pickRun, rng, validation, movement, collision, codex, review
  types/                    TypeScript types ทั้งหมด

scripts/simulate-players.ts จำลองผู้เล่น 30 คนยิง /api/start + /api/submit จริง สำหรับทดสอบจอโปรเจกเตอร์
```

`systems/scoring.ts` และ `systems/pickRun.ts` เป็น **pure functions** ที่ import ได้ทั้งฝั่ง client (`src/`) และฝั่ง server (`api/`) — คะแนนที่ผู้เล่นเห็นระหว่างเล่นกับคะแนนที่เซิร์ฟเวอร์คำนวณซ้ำตอน submit จึงตรงกันเสมอ (ยกเว้นพยายามโกง ซึ่งเซิร์ฟเวอร์จะคำนวณใหม่ทับ)

---

## ติดตั้งและรันในเครื่อง

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # ตรวจ type + build production ไปที่ dist/
npm run preview    # ดูผล build
npm run test       # รัน unit tests (Vitest)
npm run test:watch # รัน Vitest แบบ watch
```

ไม่ต้องตั้งค่าอะไรเพิ่มเกมก็เล่นได้ทันทีในโหมด **Local Demo** (คะแนนเก็บใน localStorage ของเบราว์เซอร์นั้น ๆ)

---

## ตั้งค่า Leaderboard แบบ Cloud (ใช้งานจริงในห้องเรียน)

ต้องมี **Firestore (แผน Spark/ฟรี)** และ **Vercel Serverless Functions** เท่านั้น ไม่ต้องใช้ Cloud Functions หรือบัตรเครดิต

### ขั้นตอน

1. **สร้างโปรเจกต์ Firebase** ที่ https://console.firebase.google.com → เปิดใช้งาน **Firestore Database** (เลือกโหมด production, แนะนำ region `asia-southeast1`) ไม่ต้องเปิด billing

2. **เพิ่ม Web App**: Project settings → Your apps → Add app (ไอคอน `</>`) → คัดลอกค่า config (`apiKey`, `authDomain`, `projectId`, `appId` ฯลฯ) ไปใส่ในตัวแปร `VITE_FIREBASE_*` (ดูด้านล่าง) — ค่าเหล่านี้เป็นค่า public ที่ปลอดภัยสำหรับฝั่ง client

3. **สร้าง Service Account**: Project settings → Service accounts → **Generate new private key** จะได้ไฟล์ JSON มา 3 ค่าที่ต้องใช้คือ `project_id`, `client_email`, `private_key` — ใส่ในตัวแปรฝั่งเซิร์ฟเวอร์ (ห้ามใส่ `VITE_` นำหน้า และห้าม commit ไฟล์นี้ลง git เด็ดขาด)

4. **ตั้งค่า Security Rules**: Firestore Database → Rules → วางกฎนี้แล้ว Publish (ไฟล์เดียวกับ `firestore.rules` ในโปรเจกต์):

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /rooms/{room} {
         allow read: if true;
         allow write: if false;
         match /scores/{id}   { allow read: if true;  allow write: if false; }
         match /sessions/{id} { allow read, write: if false; }
       }
     }
   }
   ```

   กฎนี้ให้ **อ่านได้ทุกคน** (สำหรับ leaderboard แบบเรียลไทม์) แต่ **เขียนไม่ได้เลยจาก client** — การเขียนทั้งหมดต้องผ่าน `/api/*` ที่ใช้ `firebase-admin` (bypass rules) เท่านั้น ป้องกันไม่ให้ใครยิง Firestore ตรง ๆ มาปลอมคะแนน

5. **ตั้งค่า Environment Variables บน Vercel**: Project → Settings → Environment Variables → เพิ่มทุกตัวด้านล่างสำหรับ Production (และ Preview ถ้าต้องการ) → **Redeploy** (สำคัญมาก เพราะ Vite จะฝังค่า `VITE_*` ตอน build เท่านั้น ถ้าไม่ redeploy ค่าจะไม่อัปเดต)

6. เปิด `/host` → ใส่ PIN → สร้างห้อง (เช่น `TC7K`) → เปิด `/screen?room=TC7K` ที่โปรเจกเตอร์ → นักเรียนสแกน QR หรือเข้า `https://your-site/?room=TC7K`

### Environment Variables

สร้างไฟล์ `.env` จาก `.env.example` (ห้าม commit `.env`, มี `.gitignore` กันไว้แล้ว):

| ตัวแปร | ฝั่ง | คำอธิบาย |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Client | public, ปลอดภัยที่จะ expose |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | |
| `VITE_FIREBASE_PROJECT_ID` | Client | |
| `VITE_FIREBASE_APP_ID` | Client | |
| `FIREBASE_PROJECT_ID` | Server เท่านั้น | จาก service account |
| `FIREBASE_CLIENT_EMAIL` | Server เท่านั้น | จาก service account |
| `FIREBASE_PRIVATE_KEY` | Server เท่านั้น | จาก service account (เก็บ `\n` ไว้ โค้ดจะแปลงให้เอง) |
| `ADMIN_PIN` | Server เท่านั้น | PIN สำหรับหน้า `/host` |

**ถ้าไม่ตั้งค่าอะไรเลย** เกมยังเล่นได้ครบทุกฟีเจอร์ในโหมด Local Demo — จะมีแถบสีเหลืองแจ้งเตือนว่าเป็นโหมดทดลอง ไม่ใช่ leaderboard กลาง

### ทดสอบก่อนเข้าเรียนจริง

```bash
npx tsx scripts/simulate-players.ts --url=https://your-site.vercel.app --room=TC7K --count=30
```

จำลองผู้เล่น 30 คน (สุ่มระดับความเก่ง) ยิง `/api/start` + `/api/submit` จริง ช่วยให้เห็นหน้า `/screen` ทำงานกับข้อมูลจริงก่อนเปิดคาบ (ต้องสร้างห้องและเปิดห้องไว้ก่อนผ่าน `/host`)

### ข้อจำกัดที่ควรรู้

คำตอบที่ถูกต้องของแต่ละภารกิจยังอยู่ใน client bundle (เพราะเกมต้องให้ feedback ทันทีระหว่างเล่น) นักเรียนที่ตั้งใจเปิด DevTools อ่านโค้ดสามารถรู้คำตอบล่วงหน้าได้ แต่ระบบป้องกันได้ในระดับที่เหมาะกับห้องเรียน:
- เซิร์ฟเวอร์ **คำนวณคะแนนใหม่เสมอ** จากคำตอบที่ส่งมา (ไม่เชื่อ total ที่ client คำนวณ)
- **ส่งคะแนนซ้ำไม่ได้** (session มี `submitted: true` กันไว้)
- **เวลาต้องสมเหตุสมผล** (ระหว่าง 1–20 นาทีนับจาก start) กันการยิง API ตรง ๆ แบบไม่เล่นจริง

---

## การควบคุม

**คอมพิวเตอร์**: WASD/ลูกศร เดิน · ลากเมาส์หมุนกล้อง · scroll ซูม · E/Space โต้ตอบ · ESC หยุดชั่วคราว
**มือถือ**: จอยสติ๊กเสมือนซ้ายล่าง · ปุ่มโต้ตอบขวาล่าง · ลากนิ้วหมุนกล้อง · บีบนิ้วซูม

---

## ผลการทดสอบ

- `npm run build` ✅ ผ่าน (tsc -b + vite build, bundle หลักแยกเป็น chunk ของ HostPage/ScreenPage/Firebase อัตโนมัติ)
- `npx tsc -b --noEmit` ✅ ไม่มี TypeScript error ทั้ง app, api, และ scripts
- `npm run test` ✅ 43/43 ผ่าน (scoring, pickRun determinism, nickname/room validation, leaderboard sort & tie-break)
- ทดสอบจริงในเบราว์เซอร์: landing → nickname/room → เดินสำรวจ → 4 ภารกิจตามลำดับ (พร้อม lock icon กันข้ามลำดับ) → auto-walk → mission intro overlay (ครั้งแรกเท่านั้น) → finale flythrough → ผลลัพธ์ (คะแนนตรงกับสูตรคะแนนที่ทดสอบไว้) → เรียนรู้/ทบทวน → leaderboard local (รองรับ best-score-per-nickname) ทั้งหมดทำงานถูกต้อง ไม่มี console error ระหว่างเล่น
- ยังไม่ได้ทดสอบกับ Firestore/Vercel จริง (ต้องใช้บัญชี Firebase ของผู้ใช้เอง ตามที่ตกลงกันไว้ว่าจะเชื่อมต่อเอง)

## ข้อจำกัดที่ทราบอยู่แล้ว

- โหมด Cloud ยังไม่ได้ทดสอบกับ Firebase project จริง (ผู้ใช้จะเชื่อมต่อเอง)
- ไม่ได้ใส่ post-processing (bloom/SSAO) เพื่อรักษาประสิทธิภาพบนมือถือ/โน้ตบุ๊กโรงเรียนเป็นหลัก ตามลำดับความสำคัญที่ "เล่นลื่นได้จริง" มาก่อน "สวยที่สุด"
- หน้า landing ใช้พื้นหลัง 3D แบบ floating blocks แทนการ mount เมืองเต็มรูปแบบ เพื่อเลี่ยงการเปิด WebGL context สองอันพร้อมกัน (คอขวดด้านประสิทธิภาพ/หน่วยความจำ โดยเฉพาะมือถือ)
- คนเดินถนน/รถใช้ shared geometry/material (ไม่ใช่ `InstancedMesh` ตัวอักษรต่อตัวอักษร) เพราะจำนวนน้อย (≤15 ตัว) จึงไม่คุ้มความซับซ้อนเพิ่ม แต่ให้ผลลัพธ์ด้านประสิทธิภาพใกล้เคียงกัน
