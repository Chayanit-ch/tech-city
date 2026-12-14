import type { BuildingDef } from "../types";

export const BUILDINGS: BuildingDef[] = [
  {
    id: "hospital",
    name: "โรงพยาบาลอัจฉริยะ",
    nameEn: "Smart Hospital",
    cost: 35,
    tech: "AI และ Big Data",
    description: "ใช้ AI วิเคราะห์ข้อมูลสุขภาพเพื่อช่วยแพทย์วินิจฉัยได้แม่นยำขึ้น",
    purpose: [
      "ช่วยวิเคราะห์ข้อมูลสุขภาพ",
      "สนับสนุนบุคลากรทางการแพทย์",
      "ยกระดับบริการสาธารณสุข",
    ],
    color: "#91D9C1",
    accentColor: "#39C6D8",
  },
  {
    id: "school",
    name: "โรงเรียนอัจฉริยะ",
    nameEn: "Smart School",
    cost: 25,
    tech: "Digital Learning และ Cloud Computing",
    description: "เปิดโอกาสให้ทุกคนเข้าถึงการเรียนรู้ผ่านระบบดิจิทัลได้ทุกที่",
    purpose: [
      "เพิ่มโอกาสทางการศึกษา",
      "สนับสนุนการเรียนออนไลน์",
      "สร้างแหล่งเรียนรู้ดิจิทัล",
    ],
    color: "#F5C76B",
    accentColor: "#4169E1",
  },
  {
    id: "factory",
    name: "โรงงานอัจฉริยะ",
    nameEn: "Smart Factory",
    cost: 40,
    tech: "Automation และ Robotics",
    description: "ใช้หุ่นยนต์และระบบอัตโนมัติเพิ่มประสิทธิภาพการผลิต",
    purpose: [
      "เพิ่มประสิทธิภาพการผลิต",
      "ส่งเสริมภาคอุตสาหกรรม",
      "สร้างความต้องการทักษะใหม่",
    ],
    color: "#8875E8",
    accentColor: "#F5C76B",
  },
  {
    id: "museum",
    name: "พิพิธภัณฑ์ดิจิทัล",
    nameEn: "Digital Museum",
    cost: 20,
    tech: "VR และ Digital Technology",
    description: "อนุรักษ์มรดกทางวัฒนธรรมให้เข้าถึงง่ายผ่านเทคโนโลยีเสมือนจริง",
    purpose: [
      "อนุรักษ์มรดกทางวัฒนธรรม",
      "เผยแพร่ภูมิปัญญาท้องถิ่น",
      "สนับสนุนการเรียนรู้เชิงวัฒนธรรม",
    ],
    color: "#4169E1",
    accentColor: "#91D9C1",
  },
];

export const STARTING_BUDGET = 100;

export const BUILDING_PLOTS = [
  { id: "plot-1", position: [-8, 0, -19] as [number, number, number] },
  { id: "plot-2", position: [-4.5, 0, -21] as [number, number, number] },
  { id: "plot-3", position: [4.5, 0, -21] as [number, number, number] },
  { id: "plot-4", position: [8, 0, -19] as [number, number, number] },
  { id: "plot-5", position: [-8, 0, -9] as [number, number, number] },
  { id: "plot-6", position: [8, 0, -9] as [number, number, number] },
];
