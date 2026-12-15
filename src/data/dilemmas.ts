import type { Dilemma } from "../types";

const zero = { career: 0, society: 0, culture: 0, risk: 0 };

export const DILEMMAS: Dilemma[] = [
  {
    id: "soft-power",
    title: "เผยแพร่ประเพณีไทยสู่โลก (Soft Power)",
    scenario:
      "เมืองต้องการใช้เทคโนโลยีดิจิทัลเผยแพร่วัฒนธรรมไทยให้คนทั่วโลกรู้จัก โดยต้องรักษาความถูกต้องทางวัฒนธรรมไปพร้อมกัน",
    reportRef: "2.4.5, ตาราง 2",
    plans: [
      {
        id: "sp-best",
        text: "นิทรรศการเสมือนจริงโดยให้ชุมชนร่วมสร้างและตรวจสอบข้อมูล",
        quality: "best",
        feedback: "แนวทางนี้สมดุลระหว่างโอกาสทางเทคโนโลยีกับการเคารพเจ้าของวัฒนธรรม ทำให้ข้อมูลถูกต้องและยั่งยืน",
        meterDelta: { career: 10, society: 10, culture: 25, risk: -10 },
      },
      {
        id: "sp-partial",
        text: "ทำคลิปไวรัลเน้นยอดวิวเป็นหลัก",
        quality: "partial",
        feedback: "ได้ยอดเข้าชมสูงแต่เนื้อหาอาจขาดความลึกซึ้งทางวัฒนธรรมและไม่ยั่งยืนในระยะยาว",
        meterDelta: { career: 15, society: 5, culture: 5, risk: 15 },
      },
      {
        id: "sp-harmful",
        text: "สแกนทุกอย่างลงเน็ตโดยไม่ขออนุญาตเจ้าของผลงาน",
        quality: "harmful",
        feedback: "การเผยแพร่โดยไม่ขออนุญาตอาจละเมิดสิทธิ์ของชุมชนเจ้าของวัฒนธรรมและบิดเบือนความหมายดั้งเดิม",
        meterDelta: { career: 0, society: -10, culture: -20, risk: 35 },
      },
    ],
    safeguards: [
      { id: "sp-sg-1", text: "ตรวจสอบความถูกต้องกับปราชญ์ชุมชน", relevant: true, meterDelta: { ...zero, culture: 10, risk: -10 } },
      { id: "sp-sg-2", text: "ระบุเจ้าของผลงาน/ลิขสิทธิ์อย่างชัดเจน", relevant: true, meterDelta: { ...zero, society: 5, risk: -10 } },
      { id: "sp-sg-3", text: "ใส่เอฟเฟกต์ภาพให้เยอะที่สุด", relevant: false, meterDelta: { ...zero, risk: 5 } },
      { id: "sp-sg-4", text: "จำกัดให้ดูเฉพาะคนในประเทศ", relevant: false, meterDelta: { ...zero, culture: -5, risk: 5 } },
      { id: "sp-sg-5", text: "ใช้ AI แต่งเรื่องเพิ่มให้น่าสนใจ", relevant: false, meterDelta: { ...zero, culture: -10, risk: 15 } },
    ],
  },
  {
    id: "ai-classroom",
    title: "ใช้ AI ในห้องเรียน",
    scenario: "โรงเรียนต้องการนำ AI มาช่วยการเรียนการสอน แต่ต้องวางขอบเขตการใช้งานให้เหมาะสม",
    reportRef: "2.3.2, 2.5.3, UNESCO",
    plans: [
      {
        id: "ac-best",
        text: "ใช้ AI ช่วยอธิบาย/ฝึกฝน แต่ต้องตรวจสอบผลลัพธ์และอ้างอิงเสมอ",
        quality: "best",
        feedback: "ใช้ AI เป็นผู้ช่วยสอนโดยไม่ลดบทบาทการคิดวิเคราะห์ของนักเรียน สอดคล้องแนวทาง UNESCO",
        meterDelta: { career: 10, society: 20, culture: 5, risk: -10 },
      },
      {
        id: "ac-partial",
        text: "ห้ามใช้ AI ในห้องเรียนทั้งหมด",
        quality: "partial",
        feedback: "ปลอดภัยแต่พลาดโอกาสในการเตรียมนักเรียนให้ใช้เทคโนโลยีอย่างรู้เท่าทัน",
        meterDelta: { career: -5, society: 0, culture: 0, risk: -5 },
      },
      {
        id: "ac-harmful",
        text: "ปล่อยให้ AI ทำการบ้านแทนนักเรียนทั้งหมด",
        quality: "harmful",
        feedback: "ลดทอนการเรียนรู้ของนักเรียนและอาจนำไปสู่การทุจริตทางวิชาการ",
        meterDelta: { career: -10, society: -10, culture: 0, risk: 35 },
      },
    ],
    safeguards: [
      { id: "ac-sg-1", text: "ตรวจสอบความถูกต้องของคำตอบ AI เสมอ", relevant: true, meterDelta: { ...zero, society: 10, risk: -10 } },
      { id: "ac-sg-2", text: "ไม่ใส่ข้อมูลส่วนตัวลงในระบบ AI", relevant: true, meterDelta: { ...zero, risk: -15 } },
      { id: "ac-sg-3", text: "เลือกใช้ AI ที่ตอบเร็วที่สุดเท่านั้น", relevant: false, meterDelta: { ...zero, risk: 5 } },
      { id: "ac-sg-4", text: "ไม่ต้องแจ้งครูผู้สอนว่าใช้ AI", relevant: false, meterDelta: { ...zero, risk: 15 } },
      { id: "ac-sg-5", text: "คัดลอกคำตอบจาก AI ทั้งหมด", relevant: false, meterDelta: { ...zero, culture: -5, risk: 20 } },
    ],
  },
  {
    id: "smart-camera",
    title: "กล้องอัจฉริยะทั่วเมือง",
    scenario: "เมืองต้องการติดตั้งกล้องอัจฉริยะเพื่อจัดการจราจร แต่ต้องคำนึงถึงความเป็นส่วนตัวของประชาชน",
    reportRef: "2.3.4, 2.5.2",
    plans: [
      {
        id: "sc-best",
        text: "ใช้กล้องวิเคราะห์การจราจรโดยไม่เก็บใบหน้าและลบข้อมูลตามกำหนด",
        quality: "best",
        feedback: "ได้ประโยชน์ด้านการจัดการเมืองโดยไม่ละเมิดความเป็นส่วนตัวของประชาชน",
        meterDelta: { career: 5, society: 20, culture: 0, risk: -15 },
      },
      {
        id: "sc-partial",
        text: "ติดกล้องเฉพาะบางจุดแต่ไม่มีนโยบายจัดการข้อมูลชัดเจน",
        quality: "partial",
        feedback: "ได้ข้อมูลบางส่วนแต่ยังเสี่ยงต่อการใช้ข้อมูลผิดวัตถุประสงค์",
        meterDelta: { career: 5, society: 5, culture: 0, risk: 15 },
      },
      {
        id: "sc-harmful",
        text: "เก็บข้อมูลใบหน้าของทุกคนไว้ตลอดไป",
        quality: "harmful",
        feedback: "ละเมิดความเป็นส่วนตัวอย่างรุนแรงและเสี่ยงต่อการรั่วไหลของข้อมูลจำนวนมาก",
        meterDelta: { career: 0, society: -15, culture: 0, risk: 40 },
      },
    ],
    safeguards: [
      { id: "sc-sg-1", text: "แจ้งประชาชนอย่างโปร่งใสว่าเก็บข้อมูลอะไรบ้าง", relevant: true, meterDelta: { ...zero, society: 10, risk: -10 } },
      { id: "sc-sg-2", text: "จำกัดสิทธิ์ผู้ที่เข้าถึงข้อมูลกล้อง", relevant: true, meterDelta: { ...zero, risk: -15 } },
      { id: "sc-sg-3", text: "ขายข้อมูลให้บริษัทโฆษณา", relevant: false, meterDelta: { ...zero, society: -10, risk: 25 } },
      { id: "sc-sg-4", text: "ติดกล้องเพิ่มภายในบ้านประชาชน", relevant: false, meterDelta: { ...zero, society: -15, risk: 25 } },
      { id: "sc-sg-5", text: "ไม่ต้องมีนโยบายคุ้มครองข้อมูลใด ๆ", relevant: false, meterDelta: { ...zero, risk: 15 } },
    ],
  },
  {
    id: "ai-thai-art",
    title: "งานศิลปะไทยสร้างด้วย AI",
    scenario: "สตูดิโอออกแบบต้องการใช้ AI ช่วยสร้างลวดลายศิลปะไทยสำหรับสินค้าที่ระลึก",
    reportRef: "2.5.2 ข้อ 6, 4.4",
    plans: [
      {
        id: "at-best",
        text: "ใช้ AI เป็นเครื่องมือร่วมกับศิลปิน ระบุชัดว่าใช้ AI และเคารพลิขสิทธิ์",
        quality: "best",
        feedback: "ใช้เทคโนโลยีเสริมความคิดสร้างสรรค์โดยไม่ลบล้างคุณค่าและสิทธิ์ของศิลปินต้นฉบับ",
        meterDelta: { career: 15, society: 5, culture: 20, risk: -10 },
      },
      {
        id: "at-partial",
        text: "ใช้ AI สร้างงานอย่างเดียวเพราะต้นทุนถูกกว่า",
        quality: "partial",
        feedback: "ประหยัดต้นทุนแต่ลดบทบาทของศิลปินไทยในกระบวนการสร้างสรรค์",
        meterDelta: { career: -10, society: 0, culture: -5, risk: 10 },
      },
      {
        id: "at-harmful",
        text: "เลียนแบบลายเส้นของศิลปินโดยไม่ขออนุญาต",
        quality: "harmful",
        feedback: "ละเมิดลิขสิทธิ์และบ่อนทำลายคุณค่าทางวัฒนธรรมของผลงานต้นฉบับ",
        meterDelta: { career: -15, society: -5, culture: -20, risk: 35 },
      },
    ],
    safeguards: [
      { id: "at-sg-1", text: "ให้เครดิตเจ้าของผลงานต้นฉบับ", relevant: true, meterDelta: { ...zero, culture: 10, risk: -10 } },
      { id: "at-sg-2", text: "ตรวจสอบความถูกต้องทางวัฒนธรรมของลวดลาย", relevant: true, meterDelta: { ...zero, culture: 10, risk: -10 } },
      { id: "at-sg-3", text: "ลบลายเซ็นของศิลปินออกจากผลงาน", relevant: false, meterDelta: { ...zero, culture: -10, risk: 20 } },
      { id: "at-sg-4", text: "ผลิตให้ได้จำนวนมากที่สุดโดยไม่ตรวจสอบ", relevant: false, meterDelta: { ...zero, risk: 15 } },
      { id: "at-sg-5", text: "ไม่ต้องบอกลูกค้าว่าใช้ AI สร้าง", relevant: false, meterDelta: { ...zero, risk: 15 } },
    ],
  },
  {
    id: "remote-work",
    title: "ให้พนักงานทำงานจากระยะไกล",
    scenario: "บริษัทแห่งหนึ่งพิจารณาให้พนักงานทำงานจากที่บ้านมากขึ้นหลังนำเทคโนโลยี Cloud มาใช้",
    reportRef: "2.2.1, ตาราง 1",
    plans: [
      {
        id: "rw-best",
        text: "ทำงานแบบ Hybrid + เครื่องมือ Cloud + อบรมการบริหารเวลา",
        quality: "best",
        feedback: "สมดุลระหว่างความยืดหยุ่นและประสิทธิภาพการทำงาน พร้อมเตรียมความพร้อมให้พนักงาน",
        meterDelta: { career: 20, society: 10, culture: 0, risk: -10 },
      },
      {
        id: "rw-partial",
        text: "ให้ทำงานจากระยะไกล 100% ทันทีโดยไม่มีเครื่องมือรองรับ",
        quality: "partial",
        feedback: "ยืดหยุ่นแต่ขาดการเตรียมความพร้อมอาจทำให้งานสะดุดและสื่อสารผิดพลาด",
        meterDelta: { career: 10, society: -5, culture: 0, risk: 15 },
      },
      {
        id: "rw-harmful",
        text: "บังคับเปิดกล้องตลอดเวลาและติดตามหน้าจอทุกวินาที",
        quality: "harmful",
        feedback: "ละเมิดความเป็นส่วนตัวของพนักงานและสร้างความเครียดโดยไม่จำเป็น",
        meterDelta: { career: -10, society: -15, culture: 0, risk: 35 },
      },
    ],
    safeguards: [
      { id: "rw-sg-1", text: "ช่วยเหลือพนักงานที่ไม่มีอุปกรณ์หรืออินเทอร์เน็ต", relevant: true, meterDelta: { ...zero, society: 10, risk: -10 } },
      { id: "rw-sg-2", text: "ตั้งเป้าหมายงานให้ชัดเจนแทนการจับเวลา", relevant: true, meterDelta: { ...zero, career: 10, risk: -10 } },
      { id: "rw-sg-3", text: "ประชุมออนไลน์ทุกชั่วโมง", relevant: false, meterDelta: { ...zero, career: -5, risk: 10 } },
      { id: "rw-sg-4", text: "ตัดเงินเดือนคนที่อินเทอร์เน็ตหลุดระหว่างงาน", relevant: false, meterDelta: { ...zero, society: -10, risk: 15 } },
      { id: "rw-sg-5", text: "ไม่ต้องเก็บไฟล์งานไว้บน Cloud", relevant: false, meterDelta: { ...zero, risk: 10 } },
    ],
  },
];
