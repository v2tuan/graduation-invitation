/* ============================================================================
 * CENTRALIZED BRAND IDENTITY, CEREMONY DETAILS & PERSONALIZED GUEST LIST
 * Edit this file whenever you want to update ceremony details, photos, or add
 * more personalized guest links.
 * ============================================================================ */

export const BRAND_ASSETS = {
  university: {
    englishName: 'Ho Chi Minh City University of Technology and Engineering',
    vietnameseName: 'Trường Đại học Công nghệ Kỹ thuật TP. Hồ Chí Minh',
    shortName: 'HCM-UTE',
    website: 'https://hcmute.edu.vn/',
  },
  logo: {
    primaryUrl:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_Tr%C6%B0%E1%BB%9Dng_%C4%90%E1%BA%A1i_H%E1%BB%8Dc_S%C6%B0_Ph%E1%BA%A1m_K%E1%BB%B9_Thu%E1%BA%ADt_TP_H%E1%BB%93_Ch%C3%AD_Minh.png?width=500',
    alt: 'Official Logo of Ho Chi Minh City University of Technology and Engineering (HCM-UTE)',
  },
};

export const GRADUATION_CONFIG = {
  graduateName: 'Võ Văn Tuấn',
  university: `${BRAND_ASSETS.university.englishName} (${BRAND_ASSETS.university.shortName})`,
  universityShort: BRAND_ASSETS.university.shortName,
  major: 'Information Technology',
  graduationClass: '2026',

  // Ceremony Details
  ceremonyDate: 'Saturday, January 9, 2027',
  ceremonyTime: '07:00 AM — 11:00 AM (GMT+7)',
  ceremonyVenue: 'Ho Chi Minh City University of Technology and Engineering (HCM-UTE)',
  ceremonyAddress: '01 Vo Van Ngan Street, Linh Chieu Ward, Thu Duc City, Ho Chi Minh City',
  googleMapsUrl: 'https://maps.app.goo.gl/pUtUH4GihpQ5QXx77',
  googleMapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3918.485467534978!2d106.77191309999999!3d10.8506324!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31752763f23816ab%3A0x282f711441b6916f!2sHCMC%20University%20of%20Technology%20and%20Engineering!5e0!3m2!1sen!2s!4v1798571877420!5m2!1sen!2s',
  arrivalNotes:
    'As auditorium seating is limited to one family member per graduate during the formal ceremony (07:00 AM – 11:00 AM), friends and colleagues are warmly encouraged to arrive toward the end of the ceremony (around 10:30 AM – 11:00 AM) so you will not have to wait outside—we can meet right on campus for photos and celebrations! Guest parking is available inside the HCM-UTE campus.',

  // ISO Date for live countdown & Google Calendar (GMT+7)
  targetIsoDate: '2027-01-09T07:00:00+07:00',

  // Background Music (place any MP3 inside /public/music/ to swap)
  bgMusicUrl: '/music/canon-in-d.mp3',
  bgMusicStartTime: 60, // Starts at 01:00 where harp + soaring Canon in D melody enters
  bgMusicTitle: 'Canon in D Major — Kevin MacLeod',
  bgMusicCredit: 'Music: "Canon in D Major" by Kevin MacLeod (incompetech.com), CC BY 4.0',

  // Optional personal photos: place images inside /public/images/ and set paths like '/images/portrait.jpg'
  portraitPhotoUrl: '',
  campusPhotoUrl: '',

  // Share base URL: automatically uses your live domain (e.g. https://graduation-invitation.vercel.app/invitation)
  getShareBaseUrl: () => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/invitation`;
    }
    return 'https://tuanvo-graduation.vercel.app/invitation';
  },

  // Google Apps Script Web App URL for RSVP & Public Wishes (can be overridden via VITE_GOOGLE_SCRIPT_URL)
  googleAppsScriptUrl:
    import.meta.env.VITE_GOOGLE_SCRIPT_URL ||
    'https://script.google.com/macros/s/AKfycby5CVH5x38tDNgHS-GeBV7frIIr4n0BlxCTejR_e35Sow623PyhVJJEJQ_AkiQZUQLSkQ/exec',
};

/* ============================================================================
 * GROUP MESSAGE TEMPLATES
 * ============================================================================ */
export const GROUP_TEMPLATES = {
  family: {
    label: 'For Family',
    heroOpening:
      'With a heart full of love and endless gratitude, I invite you to share in the celebration of a milestone made possible by your unwavering sacrifice and belief in me.',
    paragraphs: [
      'Every step of my academic journey has been guided by the warmth, patience, and quiet strength you have given me from the very beginning. Through late nights of study, demanding projects, and moments of doubt, knowing that I always had your love behind me made every challenge worthwhile.',
      'As I prepare to receive my degree in Information Technology at Ho Chi Minh City University of Technology and Engineering (HCM-UTE), this achievement belongs just as much to you as it does to me. It would be my deepest honor to look out into the hall and see you there.',
      'Please join me in celebrating this milestone together as a family—your presence will make this day truly unforgettable.',
    ],
    signOff: 'With all my love and gratitude,',
  },
  relatives: {
    label: 'For Relatives',
    heroOpening:
      'With great joy and gratitude, I would like to invite you to celebrate one of the most meaningful milestones in my academic journey.',
    paragraphs: [
      'Every journey has its own story, and mine would not have been the same without the kindness, encouragement, and thoughtful support of the family and relatives who have watched me grow over the years.',
      'As I reach the conclusion of my studies in Information Technology at Ho Chi Minh City University of Technology and Engineering (HCM-UTE), I am deeply grateful for the warmth and guidance you have always shown me.',
      'It would be a true honor to welcome you to my graduation ceremony and share this proud moment together. Your presence would mean a great deal to me.',
    ],
    signOff: 'With respect and warm gratitude,',
  },
  friends: {
    label: 'For Friends',
    heroOpening:
      'From our high school days to the paths we walk today, I would love for you to be there as I celebrate this special milestone.',
    paragraphs: [
      'Even though our paths branched out after high school, the memories we shared back then and the friendship we have kept over the years remain some of the things I treasure most.',
      'As I officially graduate in Information Technology from Ho Chi Minh City University of Technology and Engineering (HCM-UTE), reaching this milestone feels infinitely more meaningful knowing I can share it with the friends who have known me since our school days.',
      'I would be thrilled to have you join me at the ceremony, catch up, take a few timeless photos together, and celebrate the start of this next chapter.',
    ],
    signOff: 'Warmly and with appreciation,',
  },
  teammates: {
    label: 'For University Friends & Teammates',
    heroOpening:
      'From late-night projects in class to unforgettable matches on the pitch, I would love to have the whole squad there to celebrate this milestone together.',
    paragraphs: [
      'Looking back on my years at Ho Chi Minh City University of Technology and Engineering (HCM-UTE), the best memories were never just inside the classroom—they were built with all of you, from surviving deadlines together to fighting side by side on the football pitch.',
      'Whether we were celebrating a great goal, laughing after exhausting matches, or pushing each other through tough semesters, having you as both university friends and teammates made this entire journey truly unforgettable.',
      'As I officially graduate with the Class of 2026, it would not feel complete without the whole team there. Come join me on campus toward the end of the ceremony so we can catch up, celebrate, and capture a legendary team photo together!',
    ],
    signOff: 'With gratitude and team spirit,',
  },
  teachers: {
    label: 'For Faculty & Mentors',
    heroOpening:
      'With profound respect and appreciation, I would be deeply honored to invite you to attend my graduation ceremony and witness the culmination of your guidance.',
    paragraphs: [
      'A meaningful education is shaped not only by curriculum, but by the mentors who inspire curiosity, discipline, and integrity. Throughout my studies in Information Technology, your lectures, thoughtful feedback, and dedication have left a lasting impression on both my work and my character.',
      'As I prepare to graduate from Ho Chi Minh City University of Technology and Engineering (HCM-UTE), I carry forward the lessons and standards you instilled in me with sincere gratitude.',
      'It would be a great privilege to welcome you to this ceremony and thank you in person for the pivotal role you have played in my academic journey.',
    ],
    signOff: 'With deepest respect and gratitude,',
  },
  colleagues: {
    label: 'For Colleagues',
    heroOpening:
      'It is my pleasure to invite you to celebrate a significant personal and academic milestone as I complete my degree in Information Technology.',
    paragraphs: [
      'Working alongside you has been one of the most rewarding parts of my recent journey. Balancing academic commitments with professional growth taught me invaluable lessons, and your collaboration, professionalism, and encouragement made all the difference.',
      'As I officially graduate with the Class of 2026 from Ho Chi Minh City University of Technology and Engineering (HCM-UTE), I would be delighted to share this occasion with the colleagues who have supported and inspired me along the way.',
      'I sincerely hope you will be able to join me in celebrating this milestone.',
    ],
    signOff: 'With sincere appreciation,',
  },
  general: {
    label: 'General Invitation',
    heroOpening:
      'With great joy and gratitude, I would like to invite you to celebrate one of the most meaningful milestones in my academic journey.',
    paragraphs: [
      'Every journey has its own story, and mine would not have been the same without the kindness, encouragement, and support of the people around me.',
      'As I reach this meaningful milestone in Information Technology at Ho Chi Minh City University of Technology and Engineering (HCM-UTE), I would be truly honored to have you join me in celebrating this special occasion.',
      'Your presence would mean a great deal to me as we mark the close of this chapter and look ahead to the future.',
    ],
    signOff: 'With gratitude,',
  },
};

/* ============================================================================
 * PERSONALIZED GUEST LIST
 * Each key is the URL slug: /invitation/<slug>
 * Example: 'minh-anh' -> https://your-site.vercel.app/invitation/minh-anh
 * ============================================================================ */
export const GUESTS = {
  family: {
    slug: 'family',
    displayName: 'Mom, Dad & Family',
    salutation: 'Dear Mom, Dad & Family,',
    group: 'family',
    postscript:
      'P.S. Thank you for being my home and my greatest inspiration through every single semester.',
  },

  // Friends
  'thu-nguyen-truong': {
    slug: 'thu-nguyen-truong',
    displayName: 'Thu Nguyen Truong',
    salutation: 'Dear Thu Nguyen Truong,',
    group: 'friends',
    postscript:
      'P.S. Can’t wait to catch up and capture a few great photos together after the ceremony!',
  },
  'van-thanh-nguyen': {
    slug: 'van-thanh-nguyen',
    displayName: 'Van Thanh Nguyen',
    salutation: 'Dear Van Thanh Nguyen,',
    group: 'friends',
    postscript:
      'P.S. Can’t wait to catch up and capture a few great photos together after the ceremony!',
  },
  'anh-thi-vuong': {
    slug: 'anh-thi-vuong',
    displayName: 'Anh Thi Vuong',
    salutation: 'Dear Anh Thi Vuong,',
    group: 'friends',
    postscript:
      'P.S. Can’t wait to catch up and capture a few great photos together after the ceremony!',
  },
  'kha-hieu-vuong': {
    slug: 'kha-hieu-vuong',
    displayName: 'Kha Hieu Vuong',
    salutation: 'Dear Kha Hieu Vuong,',
    group: 'friends',
    postscript:
      'P.S. Can’t wait to catch up and capture a few great photos together after the ceremony!',
  },
  'anh-duy': {
    slug: 'anh-duy',
    displayName: 'Anh Duy',
    salutation: 'Dear Anh Duy,',
    group: 'friends',
    postscript:
      'P.S. Can’t wait to catch up and capture a few great photos together after the ceremony!',
  },

  // University Friends & Football Teammates (Group Invitation)
  teammates: {
    slug: 'teammates',
    displayName: 'University Friends & Teammates',
    salutation: 'Dear University Friends & Teammates,',
    group: 'teammates',
    isGroupInvite: true,
    postscript:
      'P.S. Bring the squad spirit—we definitely need a full team photo on campus after the ceremony!',
  },

  // Colleagues
  'minh-tri-vo': {
    slug: 'minh-tri-vo',
    displayName: 'Minh Tri Vo (Ethan)',
    salutation: 'Dear Minh Tri Vo (Ethan),',
    group: 'colleagues',
    postscript:
      'P.S. Thank you for all the support and encouragement while I completed my studies.',
  },
  'thi-ngoc-mai-ma': {
    slug: 'thi-ngoc-mai-ma',
    displayName: 'Thi Ngoc Mai Ma (Maggie)',
    salutation: 'Dear Thi Ngoc Mai Ma (Maggie),',
    group: 'colleagues',
    postscript:
      'P.S. Thank you for all the support and encouragement while I completed my studies.',
  },
  'chi-danh-nguyen': {
    slug: 'chi-danh-nguyen',
    displayName: 'Chi Danh Nguyen (Justin)',
    salutation: 'Dear Chi Danh Nguyen (Justin),',
    group: 'colleagues',
    postscript:
      'P.S. Thank you for all the support and encouragement while I completed my studies.',
  },
  'anh-huy-nguyen': {
    slug: 'anh-huy-nguyen',
    displayName: 'Anh Huy Nguyen (Jakob)',
    salutation: 'Dear Anh Huy Nguyen (Jakob),',
    group: 'colleagues',
    postscript:
      'P.S. Thank you for all the support and encouragement while I completed my studies.',
  },
};

export const GENERAL_GUEST = {
  slug: 'general',
  displayName: 'Honored Guest',
  salutation: 'Dear Honored Guest,',
  group: 'general',
  postscript: null,
};
