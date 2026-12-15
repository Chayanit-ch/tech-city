import type { BuildingDef } from "../types";

export const BUILDINGS: BuildingDef[] = [
  {
    id: "hospital",
    name: "โรงพยาบาลอัจฉริยะ",
    nameEn: "Smart Hospital",
    cost: 35,
    tech: "AI + Big Data + Telemedicine",
    description: "ใช้ AI วิเคราะห์ข้อมูลสุขภาพและการแพทย์ทางไกลเพื่อลดระยะทางในการเข้าถึงบริการ",
    purpose: ["ช่วยวิเคราะห์ข้อมูลสุขภาพ", "สนับสนุนบุคลากรทางการแพทย์", "ลดระยะทางด้วยการแพทย์ทางไกล"],
    dimensions: ["สังคม"],
    reportRef: "2.3.3",
    color: "#91D9C1",
    accentColor: "#39C6D8",
  },
  {
    id: "school",
    name: "โรงเรียนอัจฉริยะ",
    nameEn: "Smart School",
    cost: 25,
    tech: "Cloud Computing + ห้องเรียนออนไลน์",
    description: "เปิดโอกาสให้ทุกคนเข้าถึงการเรียนรู้ผ่านระบบดิจิทัลได้ทุกที่",
    purpose: ["เพิ่มโอกาสทางการศึกษา", "สนับสนุนการเรียนออนไลน์", "เก็บสื่อการเรียนรู้บน Cloud"],
    dimensions: ["สังคม"],
    reportRef: "2.3.2",
    color: "#F5C76B",
    accentColor: "#4169E1",
  },
  {
    id: "factory",
    name: "โรงงานอัจฉริยะ",
    nameEn: "Smart Factory",
    cost: 40,
    tech: "Automation + Robotics",
    description: "ใช้หุ่นยนต์และระบบอัตโนมัติเพิ่มประสิทธิภาพการผลิต",
    purpose: ["เพิ่มประสิทธิภาพการผลิต", "ส่งเสริมภาคอุตสาหกรรม", "สร้างความต้องการทักษะใหม่"],
    dimensions: ["อาชีพ"],
    reportRef: "2.2.3",
    color: "#8875E8",
    accentColor: "#F5C76B",
  },
  {
    id: "museum",
    name: "พิพิธภัณฑ์ดิจิทัล",
    nameEn: "Digital Museum",
    cost: 20,
    tech: "VR / AR + สแกน 3 มิติ",
    description: "อนุรักษ์มรดกทางวัฒนธรรมให้เข้าถึงง่ายผ่านเทคโนโลยีเสมือนจริง",
    purpose: ["อนุรักษ์มรดกทางวัฒนธรรม", "เผยแพร่ภูมิปัญญาท้องถิ่น", "สนับสนุนการเรียนรู้เชิงวัฒนธรรม"],
    dimensions: ["วัฒนธรรม"],
    reportRef: "2.4.3",
    color: "#4169E1",
    accentColor: "#91D9C1",
  },
];

export const STARTING_BUDGET = 100;

export function findBuilding(id: string) {
  return BUILDINGS.find((b) => b.id === id);
}
