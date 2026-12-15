import type { TechPoolEntry } from "../types";

export const TECH_POOL: TechPoolEntry[] = [
  {
    id: "ai",
    techId: "ai",
    label: "AI",
    reportRef: "2.1.2",
    applications: [
      {
        id: "ai-xray",
        text: "วิเคราะห์ภาพเอกซเรย์เพื่อช่วยแพทย์",
        explanation: "AI ช่วยตรวจจับความผิดปกติในภาพทางการแพทย์ได้รวดเร็วและแม่นยำขึ้น",
      },
      {
        id: "ai-chatbot",
        text: "แชตบอตตอบคำถามลูกค้า 24 ชม.",
        explanation: "AI เข้าใจภาษาธรรมชาติและตอบคำถามลูกค้าได้ตลอดเวลาโดยไม่ต้องใช้คน",
      },
      {
        id: "ai-recommend",
        text: "ระบบแนะนำสินค้าตามความสนใจ",
        explanation: "AI วิเคราะห์พฤติกรรมผู้ใช้เพื่อแนะนำสินค้าที่ตรงความต้องการ",
      },
    ],
  },
  {
    id: "bigdata",
    techId: "bigdata",
    label: "Big Data",
    reportRef: "2.1.2",
    applications: [
      {
        id: "bd-jobs",
        text: "วิเคราะห์แนวโน้มการจ้างงานจากประกาศงานจำนวนมาก",
        explanation: "Big Data รวบรวมข้อมูลประกาศงานมหาศาลเพื่อคาดการณ์ทิศทางตลาดแรงงาน",
      },
      {
        id: "bd-consumer",
        text: "วิเคราะห์พฤติกรรมผู้บริโภคจากโซเชียล",
        explanation: "Big Data ประมวลผลข้อมูลโซเชียลจำนวนมากเพื่อเข้าใจพฤติกรรมผู้บริโภค",
      },
      {
        id: "bd-transit",
        text: "หาช่วงเวลาที่คนใช้รถไฟฟ้ามากที่สุด",
        explanation: "Big Data วิเคราะห์ข้อมูลการเดินทางจำนวนมากเพื่อวางแผนเมือง",
      },
    ],
  },
  {
    id: "iot",
    techId: "iot",
    label: "IoT",
    reportRef: "2.1.2",
    applications: [
      {
        id: "iot-pm25",
        text: "เซนเซอร์วัด PM2.5 ส่งค่าขึ้นแอปแบบเรียลไทม์",
        explanation: "IoT ใช้เซนเซอร์เชื่อมต่อกันส่งข้อมูลสภาพแวดล้อมแบบเรียลไทม์",
      },
      {
        id: "iot-watch",
        text: "นาฬิกาอัจฉริยะส่งข้อมูลชีพจรให้แอป",
        explanation: "IoT เชื่อมอุปกรณ์สวมใส่กับแอปเพื่อติดตามสุขภาพแบบต่อเนื่อง",
      },
      {
        id: "iot-home",
        text: "เครื่องใช้ไฟฟ้าในบ้านสั่งงานผ่านมือถือ",
        explanation: "IoT เชื่อมต่อเครื่องใช้ไฟฟ้าให้ควบคุมได้จากระยะไกล",
      },
    ],
  },
  {
    id: "cloud",
    techId: "cloud",
    label: "Cloud Computing",
    reportRef: "2.1.2",
    applications: [
      {
        id: "cloud-doc",
        text: "ทำงานเอกสารร่วมกันจากหลายที่พร้อมกัน",
        explanation: "Cloud ทำให้หลายคนแก้ไขไฟล์เดียวกันพร้อมกันได้จากทุกที่",
      },
      {
        id: "cloud-school",
        text: "ห้องเรียนออนไลน์ส่งงานและเก็บไฟล์",
        explanation: "Cloud เก็บสื่อการเรียนและงานนักเรียนให้เข้าถึงได้ทุกที่ทุกเวลา",
      },
      {
        id: "cloud-heritage",
        text: "สำรองข้อมูลมรดกวัฒนธรรมไม่ให้สูญหาย",
        explanation: "Cloud ช่วยสำรองข้อมูลดิจิทัลของมรดกวัฒนธรรมอย่างปลอดภัย",
      },
    ],
  },
  {
    id: "robotics",
    techId: "robotics",
    label: "Robotics & Automation",
    reportRef: "2.1.2",
    applications: [
      {
        id: "robo-assembly",
        text: "หุ่นยนต์ประกอบชิ้นส่วนในโรงงาน",
        explanation: "Robotics ทำงานซ้ำ ๆ ในสายการผลิตได้แม่นยำและต่อเนื่อง",
      },
      {
        id: "robo-sort",
        text: "ระบบคัดแยกพัสดุอัตโนมัติ",
        explanation: "Automation คัดแยกพัสดุจำนวนมากได้เร็วกว่าแรงงานคน",
      },
      {
        id: "robo-pay",
        text: "ระบบชำระเงินอัตโนมัติ",
        explanation: "Automation ลดขั้นตอนและเวลาที่ใช้ในการชำระเงิน",
      },
    ],
  },
  {
    id: "vr",
    techId: "vr",
    label: "VR",
    reportRef: "2.1.2",
    applications: [
      {
        id: "vr-museum",
        text: "พิพิธภัณฑ์เสมือนจริงที่เดินชมได้ 360°",
        explanation: "VR จำลองสถานที่ให้เดินสำรวจได้โดยไม่ต้องเดินทางจริง",
      },
      {
        id: "vr-training",
        text: "จำลองสถานการณ์ฝึกอบรมโดยไม่ต้องเสี่ยงจริง",
        explanation: "VR สร้างสถานการณ์จำลองที่ปลอดภัยสำหรับการฝึกฝน",
      },
      {
        id: "vr-tour",
        text: "ทัวร์โบราณสถานจากในห้องเรียน",
        explanation: "VR พาผู้เรียนไปสัมผัสประสบการณ์สถานที่จริงจากในห้องเรียน",
      },
    ],
  },
  {
    id: "ar",
    techId: "ar",
    label: "AR",
    reportRef: "2.1.2",
    applications: [
      {
        id: "ar-heritage",
        text: "ส่องกล้องมือถือที่โบราณสถานแล้วเห็นภาพจำลองซ้อนทับ",
        explanation: "AR ซ้อนภาพดิจิทัลบนโลกจริงผ่านกล้องมือถือ",
      },
      {
        id: "ar-furniture",
        text: "ลองวางเฟอร์นิเจอร์ในห้องผ่านกล้อง",
        explanation: "AR ช่วยให้เห็นภาพวัตถุเสมือนในพื้นที่จริงก่อนตัดสินใจซื้อ",
      },
      {
        id: "ar-museum-sign",
        text: "สแกนป้ายในพิพิธภัณฑ์แล้วมีข้อมูลเด้งขึ้นมา",
        explanation: "AR เพิ่มข้อมูลดิจิทัลซ้อนทับป้ายนิทรรศการแบบอินเทอร์แอกทีฟ",
      },
    ],
  },
];
