// Fills in the college name from an email address. Anyone can still change it.
const COLLEGES = {
  'iitd.ac.in': 'IIT Delhi',
  'iitb.ac.in': 'IIT Bombay',
  'iitm.ac.in': 'IIT Madras',
  'iitk.ac.in': 'IIT Kanpur',
  'iitkgp.ac.in': 'IIT Kharagpur',
  'iitr.ac.in': 'IIT Roorkee',
  'iitg.ac.in': 'IIT Guwahati',
  'iith.ac.in': 'IIT Hyderabad',
  'iitbhu.ac.in': 'IIT BHU',
  'iitj.ac.in': 'IIT Jodhpur',
  'iitpkd.ac.in': 'IIT Palakkad',
  'iitdh.ac.in': 'IIT Dharwad',
  'nitt.edu': 'NIT Trichy',
  'nitk.edu.in': 'NIT Karnataka',
  'nitw.ac.in': 'NIT Warangal',
  'nitc.ac.in': 'NIT Calicut',
  'nitp.ac.in': 'NIT Patna',
  'mnit.ac.in': 'MNIT Jaipur',
  'vnit.ac.in': 'VNIT Nagpur',
  'iiitd.ac.in': 'IIIT Delhi',
  'iiitb.ac.in': 'IIIT Bangalore',
  'iiit.ac.in': 'IIIT Hyderabad',
  'iiita.ac.in': 'IIIT Allahabad',
  'iiitl.ac.in': 'IIIT Lucknow',
  'bits-pilani.ac.in': 'BITS Pilani',
  'hyderabad.bits-pilani.ac.in': 'BITS Hyderabad',
  'goa.bits-pilani.ac.in': 'BITS Goa',
  'dubai.bits-pilani.ac.in': 'BITS Dubai',
  'vit.ac.in': 'VIT Vellore',
  'vitap.ac.in': 'VIT AP',
  'vitbhopal.ac.in': 'VIT Bhopal',
  'vit.edu': 'VIT Vellore',
  'srmist.edu.in': 'SRM Institute',
  'srm.edu.in': 'SRM University',
  'dtu.ac.in': 'Delhi Technological University',
  'nsut.ac.in': 'Netaji Subhas University of Technology',
  'igdtuw.ac.in': 'IGDTUW Delhi',
  'du.ac.in': 'Delhi University',
  'jmi.ac.in': 'Jamia Millia Islamia',
  'jnu.ac.in': 'JNU Delhi',
  'ipu.ac.in': 'Indraprastha University',
  'amity.edu': 'Amity University',
  'manipal.edu': 'Manipal University',
  'thapar.edu': 'Thapar Institute',
  'chitkara.edu.in': 'Chitkara University',
  'bennett.edu.in': 'Bennett University',
  'snu.edu.in': 'Shiv Nadar University',
  'ashoka.edu.in': 'Ashoka University',
  'krea.edu.in': 'Krea University',
  'pec.ac.in': 'Punjab Engineering College',
  'pu.ac.in': 'Punjab University',
  'iiserpune.ac.in': 'IISER Pune',
  'iiserkol.ac.in': 'IISER Kolkata',
  'iiserb.ac.in': 'IISER Bhopal',
  'sjce.ac.in': 'SJCE Mysore',
  'sjtu.edu.cn': 'SJTU',
  'mit.edu': 'MIT',
  'stanford.edu': 'Stanford University'
};

export const isCollegeEmail = (email) => /^[^@\s]+@([a-z0-9-]+\.)+(edu|edu\.[a-z]{2}|ac\.[a-z]{2})$/i.test(email.trim());

export function collegeOf(email) {
  const parts = email.trim().toLowerCase().split('@')[1]?.split('.') ?? [];
  for (let i = 0; i < parts.length - 1; i++) {
    const found = COLLEGES[parts.slice(i).join('.')];
    if (found) return found;
  }
  return '';
}
