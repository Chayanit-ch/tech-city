import type { KnowledgeCard } from "../types";

/**
 * tag links a card to the run-time item that unlocks it:
 * a TechId ("ai" | "bigdata" | ...), a BuildingType id, a CrisisCase id,
 * a Dilemma id, or a MissionId ("planner" | "puzzle" | "detective" | "future")
 * for cards that unlock just by completing that mission at all.
 */
export const KNOWLEDGE_CARDS: KnowledgeCard[] = [
  // 6 digital technology types per the report (2.1.2) — VR and AR count as
  // ONE type there, but each still gets its own card since the report
  // describes both separately.
  { id: "k-ai", title: "AI (ปัญญาประดิษฐ์)", fact: "ระบบที่เรียนรู้จากข้อมูลและตัดสินใจแทนมนุษย์ได้ในหลายงาน เช่น วิเคราะห์ภาพ ตอบคำถาม", reportRef: "2.1.2", tag: "ai" },
  { id: "k-bigdata", title: "Big Data", fact: "การจัดเก็บและวิเคราะห์ข้อมูลปริมาณมหาศาลเพื่อค้นหาแนวโน้มที่มนุษย์มองไม่เห็นด้วยตาเปล่า", reportRef: "2.1.2", tag: "bigdata" },
  { id: "k-iot", title: "IoT (Internet of Things)", fact: "อุปกรณ์ต่าง ๆ เชื่อมต่อกันผ่านอินเทอร์เน็ตและส่งข้อมูลหากันแบบเรียลไทม์", reportRef: "2.1.2", tag: "iot" },
  { id: "k-cloud", title: "Cloud Computing", fact: "การเก็บและประมวลผลข้อมูลบนเซิร์ฟเวอร์ระยะไกล ทำให้เข้าถึงได้ทุกที่ทุกเวลา", reportRef: "2.1.2", tag: "cloud" },
  { id: "k-robotics", title: "Robotics & Automation", fact: "หุ่นยนต์และระบบอัตโนมัติทำงานซ้ำ ๆ แทนมนุษย์ได้แม่นยำและต่อเนื่องกว่า", reportRef: "2.1.2", tag: "robotics" },
  { id: "k-vr", title: "VR (Virtual Reality)", fact: "เทคโนโลยีเสมือนจริงที่พาผู้ใช้เข้าไปอยู่ในโลกจำลองได้แบบ 360 องศา", reportRef: "2.1.2", tag: "vr" },
  { id: "k-ar", title: "AR (Augmented Reality)", fact: "เทคโนโลยีที่ซ้อนภาพดิจิทัลลงบนโลกจริงผ่านกล้องมือถือหรืออุปกรณ์สวมใส่", reportRef: "2.1.2", tag: "ar" },

  // technological change — 2.1.3
  { id: "k-tech-change", title: "การเปลี่ยนแปลงของเทคโนโลยี", fact: "เทคโนโลยีเปลี่ยนแปลงเร็วขึ้นเรื่อย ๆ และส่งผลต่อการใช้ชีวิต การทำงาน และวัฒนธรรมพร้อมกัน", reportRef: "2.1.3", tag: "planner" },

  // 7 new careers — 2.2.2
  { id: "k-career-ds", title: "Data Scientist", fact: "นักวิเคราะห์ข้อมูลที่ใช้สถิติและ Big Data เพื่อหาข้อมูลเชิงลึกให้ธุรกิจตัดสินใจ", reportRef: "2.2.2", tag: "bigdata" },
  { id: "k-career-aie", title: "AI Engineer", fact: "ผู้ออกแบบและพัฒนาระบบ AI ให้ทำงานได้จริงในผลิตภัณฑ์หรือบริการต่าง ๆ", reportRef: "2.2.2", tag: "ai" },
  { id: "k-career-dev", title: "Software Developer", fact: "ผู้เขียนโปรแกรมและพัฒนาแอปพลิเคชันหรือเว็บไซต์ที่คนทั่วโลกใช้งานทุกวัน", reportRef: "2.2.2", tag: "cloud" },
  { id: "k-career-cyber", title: "Cybersecurity Specialist", fact: "ผู้เชี่ยวชาญด้านการป้องกันระบบและข้อมูลจากการโจมตีทางไซเบอร์", reportRef: "2.2.2", tag: "data-leak" },
  { id: "k-career-dm", title: "Digital Marketer", fact: "นักการตลาดที่ใช้ข้อมูลและแพลตฟอร์มออนไลน์วางแผนโฆษณาให้ตรงกลุ่มเป้าหมาย", reportRef: "2.2.2", tag: "soft-power" },
  { id: "k-career-uiux", title: "UX/UI Designer", fact: "ผู้ออกแบบประสบการณ์และหน้าตาแอปหรือเว็บไซต์ให้ใช้งานง่ายและสวยงาม", reportRef: "2.2.2", tag: "school" },
  { id: "k-career-cc", title: "Content Creator", fact: "ผู้สร้างสรรค์เนื้อหาเผยแพร่บนแพลตฟอร์มออนไลน์ ปัจจุบันเป็นอาชีพที่เติบโตเร็วมาก", reportRef: "2.2.2", tag: "soft-power" },

  // skills + WEF — 2.2.4
  { id: "k-skills-digital", title: "ทักษะยุคดิจิทัล", fact: "ทักษะดิจิทัล การคิดวิเคราะห์ และการปรับตัว คือทักษะที่จำเป็นที่สุดสำหรับอาชีพในอนาคต", reportRef: "2.2.4", tag: "school" },
  { id: "k-wef-2025", title: "WEF Future of Jobs Report 2025", fact: "รายงานคาดการณ์ว่าหลายอาชีพจะเปลี่ยนไปใน 5 ปีข้างหน้า และทักษะดิจิทัลจะยิ่งสำคัญขึ้น", reportRef: "2.2.4", tag: "factory" },

  // society — 2.3.x
  { id: "k-communication", title: "การสื่อสารยุคดิจิทัล", fact: "เทคโนโลยีทำให้การสื่อสารรวดเร็วไร้พรมแดน แต่ก็เพิ่มความเสี่ยงเรื่องข่าวปลอม", reportRef: "2.3.1", tag: "fake-news-scam" },
  { id: "k-education", title: "การศึกษาออนไลน์", fact: "Cloud และห้องเรียนออนไลน์ช่วยให้ผู้เรียนเข้าถึงความรู้ได้แม้อยู่ห่างไกล", reportRef: "2.3.2", tag: "school" },
  { id: "k-telemedicine", title: "การแพทย์ทางไกล (Telemedicine)", fact: "ผู้ป่วยในพื้นที่ห่างไกลพบแพทย์ผ่านวิดีโอคอลได้โดยไม่ต้องเดินทางไกล", reportRef: "2.3.3", tag: "hospital" },
  { id: "k-smartcity", title: "Smart City", fact: "เมืองอัจฉริยะใช้ข้อมูลจากเซนเซอร์ IoT เพื่อบริหารจัดการทรัพยากรและแก้ปัญหาเมืองแบบเรียลไทม์", reportRef: "2.3.4", tag: "iot" },
  { id: "k-digital-divide", title: "ความเหลื่อมล้ำทางดิจิทัล", fact: "ผู้ที่เข้าไม่ถึงอินเทอร์เน็ตหรืออุปกรณ์ดิจิทัลจะเสียโอกาสทางการศึกษาและอาชีพ", reportRef: "2.3.5", tag: "school" },

  // culture — 2.4.x
  { id: "k-preservation", title: "การอนุรักษ์ดิจิทัล", fact: "การสแกนและเก็บข้อมูลมรดกวัฒนธรรมในรูปดิจิทัลช่วยป้องกันการสูญหาย", reportRef: "2.4.1", tag: "museum" },
  { id: "k-culture-online", title: "วัฒนธรรมบนโลกออนไลน์", fact: "แพลตฟอร์มออนไลน์ทำให้วัฒนธรรมท้องถิ่นเข้าถึงผู้ชมทั่วโลกได้ง่ายกว่าเดิมมาก", reportRef: "2.4.2", tag: "soft-power" },
  { id: "k-vr-culture", title: "VR/AR กับงานวัฒนธรรม", fact: "VR และ AR ช่วยให้คนเข้าถึงโบราณสถานหรือพิพิธภัณฑ์ได้โดยไม่ต้องเดินทางจริง", reportRef: "2.4.3", tag: "vr" },
  { id: "k-values-change", title: "ค่านิยมที่เปลี่ยนไป", fact: "เทคโนโลยีเปลี่ยนวิถีชีวิตและค่านิยมของคนรุ่นใหม่ เช่น การบริโภคสื่อและการแสดงออกทางวัฒนธรรม", reportRef: "2.4.4", tag: "ai-thai-art" },
  { id: "k-softpower", title: "Soft Power ผ่านดิจิทัล", fact: "สื่อดิจิทัลเป็นเครื่องมือสำคัญที่ช่วยเผยแพร่ Soft Power ของวัฒนธรรมไทยสู่สายตาชาวโลก", reportRef: "2.4.5", tag: "soft-power" },

  // benefits — 2.5.1
  { id: "k-benefit-career", title: "ประโยชน์ด้านอาชีพ", fact: "เทคโนโลยีสร้างอาชีพใหม่และเพิ่มผลิตภาพการทำงานให้สูงขึ้นในหลายอุตสาหกรรม", reportRef: "2.5.1", tag: "factory" },
  { id: "k-benefit-social", title: "ประโยชน์ด้านสังคมและวัฒนธรรม", fact: "เทคโนโลยีช่วยลดความเหลื่อมล้ำในการเข้าถึงบริการและเผยแพร่วัฒนธรรมได้กว้างไกลขึ้น", reportRef: "2.5.1", tag: "remote-hospital" },

  // 6 negative impacts — 2.5.2
  { id: "k-neg-job", title: "ผลกระทบ: การตกงาน", fact: "Automation อาจแทนที่แรงงานบางประเภท หากไม่มีการอัปสกิลล่วงหน้า", reportRef: "2.5.2", tag: "factory-automation" },
  { id: "k-neg-privacy", title: "ผลกระทบ: ความเป็นส่วนตัว", fact: "การเก็บข้อมูลจำนวนมากเพิ่มความเสี่ยงที่ข้อมูลส่วนบุคคลจะรั่วไหลหรือถูกนำไปใช้ผิดวัตถุประสงค์", reportRef: "2.5.2", tag: "data-leak" },
  { id: "k-neg-fakenews", title: "ผลกระทบ: ข่าวปลอม", fact: "ข้อมูลเท็จแพร่กระจายได้เร็วมากบนโซเชียลมีเดีย โดยเฉพาะในกลุ่มที่ขาดทักษะรู้เท่าทันสื่อ", reportRef: "2.5.2", tag: "fake-news-scam" },
  { id: "k-neg-divide", title: "ผลกระทบ: ความเหลื่อมล้ำ", fact: "คนที่เข้าไม่ถึงเทคโนโลยีจะยิ่งตามหลังคนที่เข้าถึงได้ในหลายมิติของชีวิต", reportRef: "2.5.2", tag: "digital-divide-school" },
  { id: "k-neg-culture", title: "ผลกระทบ: การสูญเสียอัตลักษณ์", fact: "การใช้เทคโนโลยีอย่างไม่ระวังอาจทำให้คุณค่าดั้งเดิมของวัฒนธรรมท้องถิ่นถูกบิดเบือนหรือเลือนหาย", reportRef: "2.5.2", tag: "ai-thai-art" },
  { id: "k-neg-health", title: "ผลกระทบ: สุขภาพและความเครียด", fact: "การใช้เทคโนโลยีมากเกินไปหรือถูกเฝ้าติดตามตลอดเวลาอาจส่งผลต่อสุขภาพจิตและความเป็นส่วนตัว", reportRef: "2.5.2", tag: "remote-work" },

  // ethics — 2.5.3
  { id: "k-ethics", title: "จริยธรรมทางเทคโนโลยี", fact: "การใช้เทคโนโลยีต้องคำนึงถึงความเป็นธรรม ความโปร่งใส และผลกระทบต่อผู้อื่นเสมอ", reportRef: "2.5.3", tag: "data-leak" },
  { id: "k-unesco-ai", title: "UNESCO AI Ethics Recommendation", fact: "ข้อแนะนำระดับโลกของ UNESCO เรื่องจริยธรรม AI เน้นสิทธิมนุษยชน ความโปร่งใส และการไม่เลือกปฏิบัติ", reportRef: "2.5.3", tag: "ai-classroom" },

  // guidelines — 4.4
  { id: "k-guide-career", title: "แนวทาง: ด้านอาชีพ", fact: "ควรส่งเสริมการเรียนรู้ตลอดชีวิตและอัปสกิลแรงงานให้ทำงานร่วมกับเทคโนโลยีได้", reportRef: "4.4", tag: "school" },
  { id: "k-guide-social", title: "แนวทาง: ด้านสังคม", fact: "ควรลดความเหลื่อมล้ำทางดิจิทัลด้วยโครงสร้างพื้นฐานและการให้ความรู้ที่ทั่วถึง", reportRef: "4.4", tag: "smart-camera" },
  { id: "k-guide-culture", title: "แนวทาง: ด้านวัฒนธรรม", fact: "ควรใช้เทคโนโลยีเผยแพร่วัฒนธรรมโดยให้ชุมชนเจ้าของวัฒนธรรมมีส่วนร่วมเสมอ", reportRef: "4.4", tag: "museum" },
];

export const TOTAL_KNOWLEDGE_CARDS = KNOWLEDGE_CARDS.length;
