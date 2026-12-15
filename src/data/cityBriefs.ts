import type { CityBrief } from "../types";

export const CITY_BRIEFS: CityBrief[] = [
  {
    id: "factory-town",
    name: "เมืองโรงงาน",
    problems: [
      { id: "ft-1", text: "ผลผลิตในโรงงานต่ำ ต้นทุนสูง ต้องการเทคโนโลยีเพิ่มประสิทธิภาพ", solvedBy: ["factory"] },
      { id: "ft-2", text: "เด็กในเมืองขาดโอกาสเข้าถึงการศึกษาที่มีคุณภาพ", solvedBy: ["school"] },
      { id: "ft-3", text: "ประชาชนเข้าไม่ถึงบริการสุขภาพที่รวดเร็ว", solvedBy: ["hospital"] },
    ],
  },
  {
    id: "remote-town",
    name: "เมืองห่างไกล",
    problems: [
      { id: "rt-1", text: "โรงพยาบาลอยู่ไกล ผู้ป่วยเดินทางลำบาก", solvedBy: ["hospital"] },
      { id: "rt-2", text: "นักเรียนเข้าถึงสื่อการเรียนไม่เท่ากัน", solvedBy: ["school"] },
      { id: "rt-3", text: "ภูมิปัญญาท้องถิ่นไม่มีคนสืบทอด", solvedBy: ["museum"] },
    ],
  },
  {
    id: "fading-culture",
    name: "เมืองวัฒนธรรมเลือนหาย",
    problems: [
      { id: "fc-1", text: "คนรุ่นใหม่ไม่สนใจประเพณีและมรดกทางวัฒนธรรมของเมือง", solvedBy: ["museum"] },
      { id: "fc-2", text: "แรงงานในเมืองขาดทักษะที่ทันกับเทคโนโลยีอุตสาหกรรมใหม่", solvedBy: ["factory"] },
      { id: "fc-3", text: "การเข้าถึงการศึกษาในพื้นที่ยังไม่ทั่วถึง", solvedBy: ["school"] },
    ],
  },
  {
    id: "tourist-town",
    name: "เมืองท่องเที่ยว",
    problems: [
      { id: "tt-1", text: "อยากอนุรักษ์และเผยแพร่วัฒนธรรมท้องถิ่นให้คนรุ่นใหม่และนักท่องเที่ยว", solvedBy: ["museum"] },
      { id: "tt-2", text: "ต้องการแรงงานทักษะสูงป้อนภาคอุตสาหกรรมท่องเที่ยวและการผลิต", solvedBy: ["factory"] },
      { id: "tt-3", text: "ผู้สูงอายุในเมืองเข้าไม่ถึงการรักษาพยาบาลที่ทันสมัย", solvedBy: ["hospital"] },
    ],
  },
];
