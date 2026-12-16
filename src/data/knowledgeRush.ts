// src/data/knowledgeRush.ts
// Knowledge Rush question bank — every item is taken directly from the report
// "เทคโนโลยีกับการพัฒนาอาชีพ สังคม วัฒนธรรม" (section numbers in reportRef).
// dim: which development dimension the item covers (used by the coverage rule).

export type Dim = 'career' | 'society' | 'culture' | 'ethics'

export interface TFItem {
  id: string; type: 'tf'; dim: Dim; reportRef: string
  statement: string; answer: boolean; explain: string
}
export interface SortCard { id: string; text: string; bin: 'career' | 'society' | 'culture'; reportRef: string }
export interface PosNegCard { id: string; text: string; bin: 'pos' | 'neg'; reportRef: string }
export interface OddItem {
  id: string; type: 'odd'; dim: Dim; reportRef: string
  prompt: string; options: string[]; oddIndex: number; explain: string
}

/* ---------- 1) Swipe true / false (right = ถูก, left = ผิด) ---------- */
export const TF_ITEMS: TFItem[] = [
  { id: 'tf01', type: 'tf', dim: 'society', reportRef: '2.3.3', answer: true,
    statement: 'การแพทย์ทางไกล (Telemedicine) ช่วยลดข้อจำกัดด้านระยะทางในการเข้าถึงบริการทางการแพทย์',
    explain: 'ผู้ป่วยปรึกษาแพทย์ได้โดยไม่ต้องเดินทางไกล' },
  { id: 'tf02', type: 'tf', dim: 'society', reportRef: '2.1.1', answer: false,
    statement: 'เทคโนโลยีหมายถึงอุปกรณ์อิเล็กทรอนิกส์และเครื่องจักรเท่านั้น',
    explain: 'เทคโนโลยีรวมถึงวิธีการและกระบวนการ เช่น ระบบการจัดการข้อมูล และกระบวนการสื่อสาร' },
  { id: 'tf03', type: 'tf', dim: 'culture', reportRef: '2.1.2', answer: true,
    statement: 'AR คือการนำข้อมูลหรือวัตถุเสมือนมาซ้อนทับกับภาพของโลกจริงผ่านอุปกรณ์ดิจิทัล',
    explain: 'AR ซ้อนข้อมูลบนโลกจริง ส่วน VR สร้างสภาพแวดล้อมจำลองขึ้นมาทั้งหมด' },
  { id: 'tf04', type: 'tf', dim: 'culture', reportRef: '2.1.2', answer: false,
    statement: 'VR คือการส่องกล้องมือถือแล้วเห็นภาพเสมือนซ้อนอยู่บนโลกจริง',
    explain: 'นั่นคือ AR — VR ทำให้รู้สึกเสมือนอยู่ในสถานที่จำลองนั้นจริง' },
  { id: 'tf05', type: 'tf', dim: 'career', reportRef: '2.1.2', answer: true,
    statement: 'Cloud Computing ช่วยให้เข้าถึงข้อมูลและทำงานร่วมกันได้จากหลายสถานที่',
    explain: 'ให้บริการพื้นที่เก็บข้อมูล โปรแกรม และกำลังประมวลผลผ่านอินเทอร์เน็ต' },
  { id: 'tf06', type: 'tf', dim: 'career', reportRef: '2.1.2', answer: false,
    statement: 'Big Data คือการเก็บข้อมูลจำนวนมากไว้ โดยไม่จำเป็นต้องนำมาวิเคราะห์',
    explain: 'Big Data คือการรวบรวมและวิเคราะห์ข้อมูลเพื่อหารูปแบบ แนวโน้ม และใช้ประกอบการตัดสินใจ' },
  { id: 'tf07', type: 'tf', dim: 'career', reportRef: '2.6', answer: true,
    statement: 'Future of Jobs Report 2025 ของ World Economic Forum ศึกษาแนวโน้มตลาดแรงงานช่วงปี 2025–2030',
    explain: 'รายงานเน้นผลของ AI และระบบอัตโนมัติต่ออาชีพและทักษะของแรงงาน' },
  { id: 'tf08', type: 'tf', dim: 'career', reportRef: '2.2.4', answer: false,
    statement: 'World Economic Forum มองว่าทักษะด้าน AI และ Big Data จะมีความสำคัญลดลงในอนาคต',
    explain: 'WEF มองว่าทักษะ AI, Big Data, ความปลอดภัยไซเบอร์ และความรู้ด้านเทคโนโลยี มีความสำคัญเพิ่มขึ้น' },
  { id: 'tf09', type: 'tf', dim: 'society', reportRef: '2.3.5', answer: true,
    statement: 'ความเหลื่อมล้ำทางดิจิทัลเกิดจากความแตกต่างในการเข้าถึงอุปกรณ์ อินเทอร์เน็ต และความรู้ด้านเทคโนโลยี',
    explain: 'ทำให้บางกลุ่มเข้าถึงการศึกษา การทำงาน และบริการสาธารณะได้จำกัด' },
  { id: 'tf10', type: 'tf', dim: 'society', reportRef: '2.3.5', answer: false,
    statement: 'แค่แจกอุปกรณ์ให้ทุกคนก็เพียงพอที่จะแก้ความเหลื่อมล้ำทางดิจิทัลได้',
    explain: 'ความเหลื่อมล้ำมาจากทั้งอุปกรณ์ อินเทอร์เน็ต และความรู้ จึงต้องแก้ให้ครบทุกด้าน' },
  { id: 'tf11', type: 'tf', dim: 'culture', reportRef: '2.4.5', answer: true,
    statement: 'Soft Power คือการสร้างอิทธิพลและดึงดูดความสนใจผ่านวัฒนธรรม ค่านิยม และภาพลักษณ์ โดยไม่ต้องใช้การบังคับ',
    explain: 'เช่น การนำเสนออาหารไทย ภาพยนตร์ เพลง และประเพณีไทยผ่านสื่อออนไลน์' },
  { id: 'tf12', type: 'tf', dim: 'culture', reportRef: '2.4.4', answer: false,
    statement: 'การรับวัฒนธรรมต่างชาติผ่านสื่อออนไลน์มีแต่ผลเสียต่อวัฒนธรรมไทย',
    explain: 'มีทั้งประโยชน์ (ความหลากหลาย การสร้างสรรค์) และข้อควรระวัง จึงควรสืบทอดวัฒนธรรมเดิมควบคู่กัน' },
  { id: 'tf13', type: 'tf', dim: 'ethics', reportRef: '2.5.3', answer: true,
    statement: 'เมื่อใช้ AI ควรตรวจสอบความถูกต้องของผลลัพธ์ก่อนนำไปใช้',
    explain: 'เป็นหลักจริยธรรมในการใช้ AI ตามรายงาน' },
  { id: 'tf14', type: 'tf', dim: 'ethics', reportRef: '2.5.3', answer: false,
    statement: 'ข้อเสนอแนะด้านจริยธรรม AI ของ UNESCO เน้นความเร็วในการพัฒนา AI มากกว่าความโปร่งใส',
    explain: 'UNESCO เน้นสิทธิมนุษยชน ความโปร่งใส ความเป็นธรรม และการคุ้มครองข้อมูลส่วนบุคคล' },
  { id: 'tf15', type: 'tf', dim: 'career', reportRef: '4.1.4', answer: true,
    statement: 'การทำงานจากระยะไกลต้องอาศัยความสามารถในการบริหารเวลาและจัดการงานด้วยตนเอง',
    explain: 'เป็นข้อจำกัดในตารางที่ 1 ผลดีและข้อจำกัดของเทคโนโลยีต่ออาชีพ' },
  { id: 'tf16', type: 'tf', dim: 'career', reportRef: '4.1.3', answer: false,
    statement: 'เมื่อมี AI และระบบอัตโนมัติแล้ว ทักษะการสื่อสารและการทำงานร่วมกับผู้อื่นก็ไม่จำเป็นอีกต่อไป',
    explain: 'ทักษะเหล่านี้ยังสำคัญ เพราะช่วยให้มนุษย์ทำงานร่วมกับเทคโนโลยีได้อย่างมีประสิทธิภาพ' },
  { id: 'tf17', type: 'tf', dim: 'culture', reportRef: '4.3.1', answer: true,
    statement: 'การสแกนสามมิติช่วยสร้างแบบจำลองโบราณสถานหรือโบราณวัตถุเพื่อการอนุรักษ์',
    explain: 'ช่วยให้คนรุ่นหลังเข้าถึงองค์ความรู้ทางวัฒนธรรมได้' },
  { id: 'tf18', type: 'tf', dim: 'culture', reportRef: '4.3.5', answer: false,
    statement: 'พิพิธภัณฑ์เสมือนจริงทดแทนการไปสถานที่จริงได้ทั้งหมด โดยไม่มีข้อจำกัดใด ๆ',
    explain: 'ตารางที่ 2 ระบุว่าผู้เรียนอาจขาดประสบการณ์จากสถานที่จริง' },
]

/* ---------- 2) Sort into อาชีพ / สังคม / วัฒนธรรม (pick 4 cards, ≥1 per bin) ---------- */
export const SORT_CARDS: SortCard[] = [
  { id: 's01', bin: 'career', reportRef: '2.2.1', text: 'ทำงานจากระยะไกลผ่านการประชุมออนไลน์' },
  { id: 's02', bin: 'career', reportRef: '2.2.2', text: 'เกิดอาชีพนักวิทยาศาสตร์ข้อมูล (Data Scientist)' },
  { id: 's03', bin: 'career', reportRef: '2.2.3', text: 'ใช้ระบบอัตโนมัติในการผลิตสินค้า' },
  { id: 's04', bin: 'career', reportRef: '4.4', text: 'เรียนรู้ทักษะ AI และการเรียนรู้ตลอดชีวิต' },
  { id: 's05', bin: 'career', reportRef: '2.2.3', text: 'ขายสินค้าผ่านแพลตฟอร์มออนไลน์' },
  { id: 's06', bin: 'society', reportRef: '2.3.3', text: 'ปรึกษาแพทย์ผ่านการแพทย์ทางไกล' },
  { id: 's07', bin: 'society', reportRef: '2.3.4', text: 'เซนเซอร์ตรวจวัด PM2.5 ในเมืองอัจฉริยะ' },
  { id: 's08', bin: 'society', reportRef: '2.3.2', text: 'เรียนผ่านแพลตฟอร์มการเรียนรู้ออนไลน์' },
  { id: 's09', bin: 'society', reportRef: '4.2.1', text: 'รู้เท่าทันสื่อและตรวจสอบข่าวปลอม' },
  { id: 's10', bin: 'society', reportRef: '4.4', text: 'ส่งเสริมการเข้าถึงอินเทอร์เน็ตอย่างเท่าเทียม' },
  { id: 's11', bin: 'culture', reportRef: '2.4.3', text: 'พิพิธภัณฑ์เสมือนจริงด้วย VR' },
  { id: 's12', bin: 'culture', reportRef: '2.4.2', text: 'คลิปประเพณีลอยกระทงบน TikTok' },
  { id: 's13', bin: 'culture', reportRef: '2.4.1', text: 'บันทึกภูมิปัญญาท้องถิ่นเป็นข้อมูลดิจิทัล' },
  { id: 's14', bin: 'culture', reportRef: '2.4.5', text: 'เผยแพร่อาหารไทยผ่านสื่อออนไลน์ (Soft Power)' },
  { id: 's15', bin: 'culture', reportRef: '4.3.1', text: 'สแกนสามมิติโบราณวัตถุ' },
]

/* ---------- 3) Benefit vs impact (pick 2 pos + 2 neg) ---------- */
export const POSNEG_CARDS: PosNegCard[] = [
  { id: 'p01', bin: 'pos', reportRef: '2.5.1', text: 'เพิ่มประสิทธิภาพและความรวดเร็วในการทำงาน' },
  { id: 'p02', bin: 'pos', reportRef: '2.5.1', text: 'เพิ่มโอกาสในการศึกษาและการประกอบอาชีพ' },
  { id: 'p03', bin: 'pos', reportRef: '2.5.1', text: 'พัฒนาระบบสาธารณสุขและบริการสาธารณะ' },
  { id: 'p04', bin: 'pos', reportRef: '2.5.1', text: 'ช่วยอนุรักษ์และเผยแพร่วัฒนธรรม' },
  { id: 'p05', bin: 'pos', reportRef: '2.5.1', text: 'สนับสนุนการแก้ปัญหาสิ่งแวดล้อมและพัฒนาเมือง' },
  { id: 'n01', bin: 'neg', reportRef: '2.5.2', text: 'แรงงานบางประเภทได้รับผลกระทบจากระบบอัตโนมัติ' },
  { id: 'n02', bin: 'neg', reportRef: '2.5.2', text: 'เกิดความเหลื่อมล้ำในการเข้าถึงเทคโนโลยี' },
  { id: 'n03', bin: 'neg', reportRef: '2.5.2', text: 'ความเสี่ยงที่ข้อมูลส่วนบุคคลรั่วไหล' },
  { id: 'n04', bin: 'neg', reportRef: '2.5.2', text: 'การเผยแพร่ข่าวปลอมและข้อมูลที่ไม่ถูกต้อง' },
  { id: 'n05', bin: 'neg', reportRef: '2.5.2', text: 'ใช้สื่อออนไลน์มากเกินไปจนกระทบความสัมพันธ์ในชีวิตจริง' },
  { id: 'n06', bin: 'neg', reportRef: '2.5.2', text: 'การละเมิดลิขสิทธิ์และการสูญเสียเอกลักษณ์ทางวัฒนธรรม' },
]

/* ---------- 4) Odd one out (tap the one that does NOT belong) ---------- */
export const ODD_ITEMS: OddItem[] = [
  { id: 'o01', type: 'odd', dim: 'career', reportRef: '2.2.2', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่อาชีพใหม่ที่เกิดจากเทคโนโลยีตามรายงาน',
    options: ['นักวิทยาศาสตร์ข้อมูล', 'นักออกแบบ UX/UI', 'ผู้สร้างสรรค์เนื้อหาดิจิทัล', 'พนักงานพิมพ์ดีด'],
    explain: 'รายงานยกตัวอย่างอาชีพใหม่ เช่น Data Scientist, AI Engineer, UX/UI Designer และ Content Creator' },
  { id: 'o02', type: 'odd', dim: 'career', reportRef: '2.1.2', oddIndex: 3,
    prompt: 'ข้อใดไม่อยู่ในเทคโนโลยีดิจิทัลสำคัญ 6 ประเภทในรายงาน',
    options: ['AI', 'IoT', 'Cloud Computing', 'Blockchain'],
    explain: '6 ประเภทได้แก่ AI, Big Data, IoT, Cloud Computing, Robotics & Automation และ VR/AR' },
  { id: 'o03', type: 'odd', dim: 'society', reportRef: '2.1.2', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่ตัวอย่างของ IoT',
    options: ['นาฬิกาอัจฉริยะ', 'เครื่องใช้ไฟฟ้าอัจฉริยะ', 'เซนเซอร์ตรวจวัดคุณภาพอากาศ', 'แชตบอตตอบคำถามลูกค้า'],
    explain: 'แชตบอตเป็นตัวอย่างของ AI ส่วน IoT คืออุปกรณ์ที่เชื่อมต่อและแลกเปลี่ยนข้อมูลกัน' },
  { id: 'o04', type: 'odd', dim: 'career', reportRef: '2.1.2', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่ตัวอย่างของหุ่นยนต์และระบบอัตโนมัติในรายงาน',
    options: ['หุ่นยนต์ในโรงงาน', 'ระบบคัดแยกสินค้า', 'ระบบชำระเงินอัตโนมัติ', 'ระบบแนะนำสินค้า'],
    explain: 'ระบบแนะนำสินค้าเป็นตัวอย่างการใช้ AI' },
  { id: 'o05', type: 'odd', dim: 'ethics', reportRef: '2.5.3', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่สิ่งที่ UNESCO ให้ความสำคัญในจริยธรรม AI',
    options: ['สิทธิมนุษยชน', 'ความโปร่งใส', 'การคุ้มครองข้อมูลส่วนบุคคล', 'การเพิ่มจำนวนผู้ใช้ให้มากที่สุด'],
    explain: 'UNESCO เน้นสิทธิมนุษยชน ความโปร่งใส ความเป็นธรรม และการคุ้มครองข้อมูลส่วนบุคคล' },
  { id: 'o06', type: 'odd', dim: 'society', reportRef: '4.4', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่แนวทาง "ด้านสังคม" ในการใช้เทคโนโลยีอย่างเหมาะสม',
    options: ['ส่งเสริมการเข้าถึงเทคโนโลยีอย่างเท่าเทียม', 'สร้างความรู้ด้านความปลอดภัยทางไซเบอร์', 'ส่งเสริมการรู้เท่าทันสื่อ', 'เผยแพร่วัฒนธรรมผ่านสื่อดิจิทัลอย่างสร้างสรรค์'],
    explain: 'การเผยแพร่วัฒนธรรมผ่านสื่อดิจิทัลเป็นแนวทางด้านวัฒนธรรม' },
  { id: 'o07', type: 'odd', dim: 'society', reportRef: '2.3.4', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่ตัวอย่างระบบในเมืองอัจฉริยะ (Smart City) ตามรายงาน',
    options: ['ระบบตรวจวัดคุณภาพอากาศ', 'ระบบจราจรอัจฉริยะ', 'ระบบบริหารจัดการพลังงาน', 'พิพิธภัณฑ์เสมือนจริง'],
    explain: 'พิพิธภัณฑ์เสมือนจริงเป็นการใช้ VR/AR ด้านวัฒนธรรม' },
  { id: 'o08', type: 'odd', dim: 'culture', reportRef: '4.3.5', oddIndex: 3,
    prompt: 'ข้อใดไม่ใช่ข้อจำกัดของเทคโนโลยีต่อวัฒนธรรม (ตารางที่ 2)',
    options: ['ข้อมูลอาจสูญหายหากไม่มีระบบสำรอง', 'อาจนำเสนอข้อมูลคลาดเคลื่อน', 'อาจเกิดการละเมิดลิขสิทธิ์', 'ช่วยเผยแพร่วัฒนธรรมสู่ระดับนานาชาติ'],
    explain: 'การเผยแพร่สู่ระดับนานาชาติเป็นผลดี ไม่ใช่ข้อจำกัด' },
]
// NOTE: oddIndex is the position in the source data. Shuffle options at render time
// and track the correct one by text, so the answer is never always in the same place.