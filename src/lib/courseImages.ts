import angularJsImg from '../assets/images/course_angular_js_1798095472872.jpg';
import cProgrammingImg from '../assets/images/course_c_programming_1798095471151.jpg';
import computerBasicsImg from '../assets/images/course_computer_basics_1798095472253.jpg';
import cppProgrammingImg from '../assets/images/course_cpp_programming_1798095472496.jpg';
import fullstackImg from '../assets/images/course_fullstack_workspace_1797575662312.jpg';
import hardwareImg from '../assets/images/course_hardware_networking_1797575661970.jpg';
import msOfficeImg from '../assets/images/course_ms_office_1798095471637.jpg';
import pythonImg from '../assets/images/course_python_1798095472219.jpg';
import reactJsImg from '../assets/images/course_react_js_1798095472946.jpg';
import webDesigningImg from '../assets/images/course_web_designing_1798095468821.jpg';
import canvaImg from '../assets/images/domain_design_canva_1797999165686.jpg';
import digitalMarketingImg from '../assets/images/domain_digital_marketing_1797999166898.jpg';
import tallyImg from '../assets/images/domain_office_accounting_1797999166936.jpg';
import labShowcaseImg from '../assets/images/hero_computer_lab_1797575662498.jpg';
import hardwareBannerImg from '../assets/images/domain_hardware_banner_1798258877822.jpg';
import marketingBannerImg from '../assets/images/domain_marketing_banner_1798258876058.jpg';
import officeBannerImg from '../assets/images/domain_office_banner_1798258876090.jpg';
import softwareBannerImg from '../assets/images/domain_software_banner_1798258876437.jpg';
import webDesignBannerImg from '../assets/images/domain_web_design_banner_1798258877037.jpg';

export type CourseCategoryKey =
  | 'All'
  | 'Programming'
  | 'Web & Design'
  | 'Marketing'
  | 'Office & Accounting'
  | 'Hardware & Networking';

export const COURSE_COVER_IMAGES: Record<string, string> = {
  'full-stack-development': fullstackImg,
  'web-designing': webDesigningImg,
  'computer-basics': computerBasicsImg,
  'ms-office': msOfficeImg,
  tally: tallyImg,
  'c-programming': cProgrammingImg,
  'cpp-programming': cppProgrammingImg,
  python: pythonImg,
  'angular-js': angularJsImg,
  'react-js': reactJsImg,
  'digital-marketing': digitalMarketingImg,
  'hardware-and-networking': hardwareImg,
  canva: canvaImg,
};

export const DOMAIN_IMAGES = {
  coding: softwareBannerImg,
  design: webDesignBannerImg,
  marketing: marketingBannerImg,
  office: officeBannerImg,
  hardware: hardwareBannerImg,
  lab: labShowcaseImg,
};

export function getCourseCategory(slug: string): Exclude<CourseCategoryKey, 'All'> {
  if (
    [
      'full-stack-development',
      'python',
      'react-js',
      'angular-js',
      'c-programming',
      'cpp-programming',
    ].includes(slug)
  ) {
    return 'Programming';
  }
  if (['web-designing', 'canva'].includes(slug)) {
    return 'Web & Design';
  }
  if (slug === 'digital-marketing') {
    return 'Marketing';
  }
  if (['ms-office', 'tally', 'computer-basics'].includes(slug)) {
    return 'Office & Accounting';
  }
  return 'Hardware & Networking';
}

export function getCourseCoverImage(slug: string): string {
  return COURSE_COVER_IMAGES[slug] || fullstackImg;
}
