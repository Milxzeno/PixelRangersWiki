import type { AppLanguage } from '../context/LanguageContext';

const EXACT_PAIRS: Array<[string, string]> = [
  ['Soon', 'Soon'],
  ['TBD', 'รออัปเดต'],
  ['Pending Trait', 'สกิลติดตัว (รอดำเนินการ)'],
  ['No Level Requirement', 'ไม่จำกัดเลเวล'],
  ['Account Level 5+', 'เลเวลบัญชี 5+'],
  ['Clear Story Chapter 1', 'ผ่านด่านเนื้อเรื่อง บทที่ 1'],
  ['Closed Beta Window', 'ช่วง Closed Beta'],
  ['Active', 'ใช้งานได้'],
  ['Expired', 'หมดอายุ'],
  ['Weapon', 'อาวุธ'],
  ['Armor', 'ชุดเกราะ'],
  ['Accessory', 'เครื่องประดับ'],
  ['Relic', 'เรลิก'],
  ['Evolution', 'วิวัฒนาการ'],
  ['Trait & Stat', 'เทรต & สเตตัส'],
  ['Crafting', 'คราฟของ'],
  ['Currency', 'สกุลเงิน'],
  ['Boss Drop', 'ดรอปจากบอส'],
  ['DPS', 'DPS'],
  ['Support', 'ซัพพอร์ต'],
  ['Hybrid', 'ไฮบริด'],
  ['Tank', 'แทงก์ (Tank)'],
  ['Jumper', 'จัมเปอร์ (Jumper)'],
  ['Mage', 'จอมเวท (Mage)'],
  ['Stand', 'สแตนด์ (Stand)'],
  ['XP Stars', 'ดาวอัปเวล (XP Stars)'],
  ['Cursed Arts', 'โลกคำสาป (Cursed Arts)'],
  ['Grand Pirates', 'โลกโจรสลัด (Grand Pirates)'],
  ['Bizarre Stands', 'โลกสแตนด์ (Bizarre Stands)'],
  ['Dragon Orbs', 'โลกดราก้อน (Dragon Orbs)'],
  ['Spirit Realm', 'โลกวิญญาณ (Spirit Realm)'],
  ['AoE', 'โจมตีหมู่ (AoE)'],
  ['Full AoE', 'โจมตีเต็มวง (Full AoE)'],
  ['Line AoE', 'โจมตีเส้นตรง (Line AoE)'],
  ['Cone AoE', 'โจมตีทรงกรวย (Cone AoE)'],
  ['Single Target', 'โจมตีเดี่ยว'],
  ['Pixel Ranger', 'Pixel Ranger'],
  ['Summon', 'สุ่มกาชา'],
  ['Banner Summon', 'สุ่มตู้แบนเนอร์'],
  ['Summon Portal', 'ตู้สุ่มตัวละคร'],
  ['Gacha', 'สุ่มกาชา'],
  ['Event', 'อีเวนต์'],
  ['Boss Raid', 'เรดบอส'],
  ['Raid', 'เรด'],
  ['Story Mode', 'โหมดเนื้อเรื่อง'],
  ['Story', 'เนื้อเรื่อง'],
  ['Legend Stages', 'ด่านตำนาน'],
  ['Infinite Mode', 'โหมดอินฟินิตี้'],
  ['Shop', 'ร้านค้า'],
  ['Raid Shop', 'ร้านค้าเรด'],
  ['Battle Pass', 'แบทเทิลพาส'],
  ['Daily Quests', 'ภารกิจรายวัน'],
  ['Daily Login', 'ล็อกอินรายวัน'],
  ['Achievements', 'ความสำเร็จ'],
  ['Forge', 'โรงตีเหล็ก'],
  ['Codes', 'แลกโค้ด'],
  ['Overall Meta', 'เมต้ารวม (Overall)'],
  ['Boss Raids', 'เรดบอส (Boss Raids)'],
  ['Beginner', 'ผู้เล่นใหม่ (Beginner)'],
  ['For players who have performed more than 400 draws', 'สำหรับผู้เล่นที่สุ่มไปแล้วมากกว่า 400 ครั้ง'],
  [
    'Only <= 400 summons before 00:00 (UTC+7)',
    'เฉพาะผู้เล่นที่สุ่มไม่เกิน 400 ครั้งก่อนเวลา 00:00 (UTC+7)',
  ],
  ['500 Gems', '500 เพชร (Gems)'],
  ['300 Gems', '300 เพชร (Gems)'],
  ['1,200 Gems', '1,200 เพชร (Gems)'],
  ['2,000 Gems + 10,000 Gold', '2,000 เพชร + 10,000 ทอง'],
];

const enToThMap = new Map<string, string>();
const thToEnMap = new Map<string, string>();

for (const [en, th] of EXACT_PAIRS) {
  enToThMap.set(en.toLowerCase(), th);
  thToEnMap.set(th.toLowerCase(), en);
}

const THAI_CHAR_REGEX = /[\u0E00-\u0E7F]/;
const LATIN_WORD_REGEX = /[a-zA-Z]{2,}/;

export function translateWikiTextSync(
  rawText: string | undefined,
  targetLang: AppLanguage,
): { text: string; matched: boolean } {
  if (!rawText) return { text: '', matched: true };
  const trimmed = rawText.trim();
  if (!trimmed) return { text: '', matched: true };

  const lower = trimmed.toLowerCase();
  if (targetLang === 'th') {
    const exact = enToThMap.get(lower);
    if (exact !== undefined) return { text: exact, matched: true };

    const expireMatch = /^expire\s+(.+)$/i.exec(trimmed);
    if (expireMatch) {
      return { text: `หมดอายุ ${expireMatch[1].trim()}`, matched: true };
    }

    const gemsGoldMatch = /^([\d,]+)\s*gems?\s*\+\s*([\d,]+)\s*gold$/i.exec(trimmed);
    if (gemsGoldMatch) {
      return {
        text: `${gemsGoldMatch[1]} เพชร + ${gemsGoldMatch[2]} ทอง`,
        matched: true,
      };
    }

    const gemsOnlyMatch = /^([\d,]+)\s*gems?$/i.exec(trimmed);
    if (gemsOnlyMatch) {
      return { text: `${gemsOnlyMatch[1]} เพชร (Gems)`, matched: true };
    }

    const statDmgMatch = /^\+(\d+%?)\s*unit damage$/i.exec(trimmed);
    if (statDmgMatch) {
      return { text: `+${statDmgMatch[1]} พลังโจมตียูนิต`, matched: true };
    }

    const statCritMatch = /^\+(\d+%?)\s*crit chance$/i.exec(trimmed);
    if (statCritMatch) {
      return { text: `+${statCritMatch[1]} อัตราคริติคอล`, matched: true };
    }

    const statCritDmgMatch = /^\+(\d+%?)\s*crit damage$/i.exec(trimmed);
    if (statCritDmgMatch) {
      return { text: `+${statCritDmgMatch[1]} ความเสียหายคริ`, matched: true };
    }

    const statRangeMatch = /^\+(\d+%?)\s*range$/i.exec(trimmed);
    if (statRangeMatch) {
      return { text: `+${statRangeMatch[1]} ระยะโจมตี`, matched: true };
    }
  } else {
    const exact = thToEnMap.get(lower);
    if (exact !== undefined) return { text: exact, matched: true };

    const expireThMatch = /^หมดอายุ\s+(.+)$/.exec(trimmed);
    if (expireThMatch) {
      return { text: `Expire ${expireThMatch[1].trim()}`, matched: true };
    }

    const gemsGoldThMatch = /^([\d,]+)\s*เพชร(?:\s*\(Gems\))?\s*\+\s*([\d,]+)\s*ทอง(?:\s*\(Gold\))?$/i.exec(
      trimmed,
    );
    if (gemsGoldThMatch) {
      return {
        text: `${gemsGoldThMatch[1]} Gems + ${gemsGoldThMatch[2]} Gold`,
        matched: true,
      };
    }

    const gemsOnlyThMatch = /^([\d,]+)\s*เพชร(?:\s*\(Gems\))?$/i.exec(trimmed);
    if (gemsOnlyThMatch) {
      return { text: `${gemsOnlyThMatch[1]} Gems`, matched: true };
    }
  }

  return { text: trimmed, matched: false };
}

export function needsRemoteTranslation(rawText: string, targetLang: AppLanguage): boolean {
  const trimmed = rawText.trim();
  if (!trimmed) return false;

  const sync = translateWikiTextSync(trimmed, targetLang);
  if (sync.matched) return false;

  if (targetLang === 'en') {
    return THAI_CHAR_REGEX.test(trimmed);
  }
  // For targetLang === 'th': translate only when text has English words and does not already contain Thai
  return !THAI_CHAR_REGEX.test(trimmed) && LATIN_WORD_REGEX.test(trimmed);
}
