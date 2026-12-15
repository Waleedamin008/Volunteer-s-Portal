import jsPDF from 'jspdf';
import {
  Application,
  FormConfig,
  Team,
  InternshipBatch,
  InterneeProgressSummary,
} from '../types';

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const generateApplicantPDF = async (
  app: Application,
  team?: Team,
  formConfig?: FormConfig
): Promise<void> => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  // Helper colors
  const NAVY = [0, 24, 48]; // #001830
  const DARK_NAVY = [0, 16, 40]; // #001028
  const GOLD = [208, 168, 96]; // #D0A860
  const LIGHT_GOLD = [235, 215, 175];
  const CHARCOAL = [37, 37, 37]; // #252525
  const MUTED_GRAY = [119, 119, 119];
  const IVORY_BG = [250, 247, 242]; // #FAF7F2

  // 1. Header Banner
  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(0, 0, pageWidth, 38, 'F');

  // Decorative Gold Strip
  doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.rect(0, 38, pageWidth, 2.5, 'F');

  // Try to render the official logo image
  let textOffset = margin + 14;
  try {
    const logoImg = await loadImage('/Logo Maqam-e-JOUD.jpeg').catch(() => loadImage('/logo.jpeg'));
    doc.addImage(logoImg, 'JPEG', margin, 7, 24, 24);
    textOffset = margin + 28;
  } catch (e) {
    // Fallback badge if image load fails
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.circle(margin + 5, 19, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text('MJ', margin + 2.5, 22.5);
    textOffset = margin + 15;
  }

  // Foundation Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MAQAM-E-JOUD FOUNDATION', textOffset, 16);

  // Urdu Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(LIGHT_GOLD[0], LIGHT_GOLD[1], LIGHT_GOLD[2]);
  doc.text('VOLUNTEER MANAGEMENT SYSTEM  |  OFFICIAL APPLICANT DOSSIER', textOffset, 23);

  // Reference Code Box on right
  doc.setFillColor(DARK_NAVY[0], DARK_NAVY[1], DARK_NAVY[2]);
  doc.roundedRect(pageWidth - margin - 58, 8, 58, 22, 2, 2, 'F');
  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(pageWidth - margin - 58, 8, 58, 22, 2, 2, 'D');

  doc.setFontSize(7.5);
  doc.setTextColor(LIGHT_GOLD[0], LIGHT_GOLD[1], LIGHT_GOLD[2]);
  doc.text('REFERENCE NUMBER', pageWidth - margin - 53, 14);

  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(app.reference_number, pageWidth - margin - 53, 22);

  y = 48;

  // Applicant Title & Status Badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text(app.full_name, margin, y);

  // Status Badge on right
  const statusLabel = app.status.replace('_', ' ').toUpperCase();
  const statusWidth = doc.getTextWidth(statusLabel) + 12;
  const statusX = pageWidth - margin - statusWidth;
  doc.setFillColor(IVORY_BG[0], IVORY_BG[1], IVORY_BG[2]);
  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.5);
  doc.roundedRect(statusX, y - 6, statusWidth, 8, 1.5, 1.5, 'FD');
  doc.setFontSize(8.5);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text(statusLabel, statusX + 6, y - 0.5);

  y += 7;

  // Team & Submission Subheader
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(MUTED_GRAY[0], MUTED_GRAY[1], MUTED_GRAY[2]);
  const teamNameStr = team?.name || app.team_name || 'Volunteer Team';
  const submitDateStr = new Date(app.submitted_at).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  doc.text(`Assigned Team: ${teamNameStr}    |    Submitted: ${submitDateStr}`, margin, y);

  y += 9;

  // Helper Section Renderer
  const renderSectionHeader = (title: string) => {
    if (y > pageHeight - 35) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(IVORY_BG[0], IVORY_BG[1], IVORY_BG[2]);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(margin, y, 2.5, 7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(title.toUpperCase(), margin + 5, y + 5);
    y += 11;
  };

  const renderFieldRow = (label: string, val: string | string[], halfWidth = false, offsetX = 0) => {
    if (y > pageHeight - 20) {
      doc.addPage();
      y = 20;
    }
    const currentX = margin + offsetX;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(MUTED_GRAY[0], MUTED_GRAY[1], MUTED_GRAY[2]);
    doc.text(label.toUpperCase(), currentX, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);

    const displayVal = Array.isArray(val) ? val.join(', ') : val || '—';
    const splitText = doc.splitTextToSize(displayVal, halfWidth ? contentWidth / 2 - 5 : contentWidth);
    doc.text(splitText, currentX, y + 4.5);

    return splitText.length * 4.5;
  };

  // Section 1: Contact & Personal Overview
  renderSectionHeader('1. Contact & Personal Details');
  const answers = app.answers || {};

  // Row 1: Phone & WhatsApp
  const phoneVal = app.phone || (answers['f_phone'] as string) || '—';
  const waVal = (answers['f_whatsapp'] as string) || phoneVal || '—';
  renderFieldRow('Phone Number', phoneVal, true, 0);
  renderFieldRow('WhatsApp Number', waVal, true, contentWidth / 2);
  y += 11;

  // Row 2: Email & City
  const emailVal = app.email || (answers['f_email'] as string) || '—';
  const cityVal = (answers['f_city'] as string) || '—';
  renderFieldRow('Email Address', emailVal, true, 0);
  renderFieldRow('City of Residence', cityVal, true, contentWidth / 2);
  y += 11;

  // Row 3: Father's Name & Gender
  const fatherVal = (answers['f_father_name'] as string) || '—';
  const genderVal = (answers['f_gender'] as string) || '—';
  renderFieldRow("Father's Name", fatherVal, true, 0);
  renderFieldRow('Gender', genderVal, true, contentWidth / 2);
  y += 13;

  // Section 2: Education & Professional Profile
  renderSectionHeader('2. Education & Professional Profile');
  const eduVal = (answers['f_education'] as string) || '—';
  const instVal = (answers['f_institution'] as string) || '—';
  renderFieldRow('Highest Qualification', eduVal, true, 0);
  renderFieldRow('Current Institution / Occupation', instVal, true, contentWidth / 2);
  y += 11;

  const skillsVal = (answers['f_skills'] as string) || '—';
  const skillsHeight = renderFieldRow('Skills and Core Competencies', skillsVal);
  y += skillsHeight + 6;

  const interestsVal = (answers['f_interests'] as string[]) || '—';
  const interestsHeight = renderFieldRow('Areas of Interest in Foundation', interestsVal);
  y += interestsHeight + 8;

  // Section 3: Availability & Commitment
  renderSectionHeader('3. Availability & Volunteer Engagement');
  const daysVal = (answers['f_available_days'] as string[]) || '—';
  const timeVal = (answers['f_available_time'] as string) || '—';
  renderFieldRow('Available Days', daysVal, true, 0);
  renderFieldRow('Available Weekly Hours', timeVal, true, contentWidth / 2);
  y += 12;

  const expVal = (answers['f_volunteer_experience'] as string) || 'None mentioned';
  const expHeight = renderFieldRow('Previous Volunteer Experience', expVal);
  y += expHeight + 8;

  // Section 4: Motivation & Vision
  renderSectionHeader('4. Motivation to Join MAQAM-E-JOUD Foundation');
  const motVal =
    (answers['f_motivation'] as string) ||
    'Applicant expressed willingness to serve through voluntary action and community dedication.';
  const motHeight = renderFieldRow('Personal Intention / Statement', motVal);
  y += motHeight + 8;

  if (answers['f_additional_info']) {
    const addVal = answers['f_additional_info'] as string;
    const addHeight = renderFieldRow('Additional Remarks / Notes from Applicant', addVal);
    y += addHeight + 8;
  }

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED_GRAY[0], MUTED_GRAY[1], MUTED_GRAY[2]);
    doc.text(
      'MAQAM-E-JOUD Foundation  |  Confidential Internal Record  |  Generated on ' +
        new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      margin,
      pageHeight - 7
    );

    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 15, pageHeight - 7);
  }

  // Save the PDF
  const safeName = app.full_name.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`${app.reference_number}_${safeName}_Dossier.pdf`);
};

export const generateInternshipCertificatePDF = async (params: {
  batch: InternshipBatch;
  summary: InterneeProgressSummary;
  totalBatchmates: number;
  honors?: string[];
}): Promise<void> => {
  const { batch, summary, totalBatchmates, honors = [] } = params;
  const { internee } = summary;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const w = doc.internal.pageSize.getWidth(); // 297
  const h = doc.internal.pageSize.getHeight(); // 210

  const NAVY = [0, 24, 48];
  const GOLD = [208, 168, 96];
  const DARK_GOLD = [168, 128, 56];
  const IVORY = [250, 247, 242];
  const CHARCOAL = [37, 37, 37];
  const MUTED = [110, 110, 110];

  // Background
  doc.setFillColor(IVORY[0], IVORY[1], IVORY[2]);
  doc.rect(0, 0, w, h, 'F');

  // Outer Navy Border
  doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setLineWidth(3.5);
  doc.rect(8, 8, w - 16, h - 16);

  // Inner Gold Border
  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, w - 24, h - 24);

  // Corner accents
  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(8, 8, 14, 14, 'F');
  doc.rect(w - 22, 8, 14, 14, 'F');
  doc.rect(8, h - 22, 14, 14, 'F');
  doc.rect(w - 22, h - 22, 14, 14, 'F');

  // Top Header Strip
  doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.rect(22, 18, w - 44, 24, 'F');

  // Logo inside header
  try {
    const logoImg = await loadImage('/Logo Maqam-e-JOUD.jpeg').catch(() => loadImage('/logo.jpeg'));
    doc.addImage(logoImg, 'JPEG', 28, 20, 20, 20);
  } catch {
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.circle(38, 30, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text('MJ', 34.5, 32);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('MAQAM-E-JOUD FOUNDATION', w / 2 + 6, 28.5, { align: 'center' });

  doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('VOLUNTEER INTERNSHIP PROGRAM  •  OFFICIAL RECORD OF SERVICE & MERIT', w / 2 + 6, 36.5, {
    align: 'center',
  });

  // Certificate Title
  const isTopper = summary.rank <= 3 || honors.length > 0;
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text(
    isTopper ? 'CERTIFICATE OF EXCELLENCE' : 'CERTIFICATE OF COMPLETION',
    w / 2,
    60,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(DARK_GOLD[0], DARK_GOLD[1], DARK_GOLD[2]);
  doc.text('THIS OFFICIAL CREDENTIAL IS PROUDLY PRESENTED TO', w / 2, 70, { align: 'center' });

  // Recipient Name
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(30);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text(internee.full_name, w / 2, 87, { align: 'center' });

  // Gold Underline below name
  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.8);
  doc.line(w / 2 - 68, 91, w / 2 + 68, 91);

  // Track & Institution subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
  const metaLine = internee.university
    ? `${internee.track} Track  •  ${internee.university}`
    : `${internee.track} Track`;
  doc.text(metaLine, w / 2, 99, { align: 'center' });

  // Body Narrative
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
  const startStr = new Date(batch.start_date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const endStr = new Date(batch.end_date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const bodyLines = doc.splitTextToSize(
    `for successfully completing the "${batch.name}" (${startStr} – ${endStr}) under MAQAM-E-JOUD Foundation, demonstrating dedication to community impact, discipline across assigned milestones, and exemplary humanitarian service.`,
    210
  );
  doc.text(bodyLines, w / 2, 111, { align: 'center', lineHeightFactor: 1.45 });

  // Performance Metrics Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.5);
  doc.roundedRect(36, 130, w - 72, 24, 3, 3, 'FD');

  const cols = [
    { label: 'COMPLETION PROGRESS', value: `${summary.progressPercent}%` },
    { label: 'TOTAL SCORE', value: `${summary.totalScore} pts` },
    { label: 'TASKS COMPLETED', value: `${summary.tasksCompleted} / ${summary.tasksAssigned}` },
    { label: 'BATCH RANKING', value: `#${summary.rank} of ${totalBatchmates}` },
  ];

  const colW = (w - 72) / 4;
  cols.forEach((col, i) => {
    const cx = 36 + colW * i + colW / 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(col.label, cx, 138, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.text(col.value, cx, 148, { align: 'center' });
  });

  // Honors Banner (if Top 3 or Category Achiever)
  if (isTopper) {
    const honorLabels: string[] = [];
    if (summary.rank === 1) honorLabels.push('1st Place — Batch Topper (Gold)');
    else if (summary.rank === 2) honorLabels.push('2nd Place — Batch Topper (Silver)');
    else if (summary.rank === 3) honorLabels.push('3rd Place — Batch Topper (Bronze)');
    honorLabels.push(...honors);

    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.roundedRect(48, 159, w - 96, 10, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.text(`HONORS AWARDED: ${honorLabels.slice(0, 3).join('  •  ')}`, w / 2, 165.5, {
      align: 'center',
    });
  }

  // Signatures & Verification Footer
  const sigY = 183;
  doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setLineWidth(0.4);
  doc.line(36, sigY, 96, sigY);
  doc.line(w - 96, sigY, w - 36, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.text('Foundation Administrator', 66, sigY + 5, { align: 'center' });
  doc.text(batch.mentor_name || 'Program Coordinator', w - 66, sigY + 5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
  doc.text('MAQAM-E-JOUD Foundation', 66, sigY + 9.5, { align: 'center' });
  doc.text('Volunteer Internship Program', w - 66, sigY + 9.5, { align: 'center' });

  // Verification Code center bottom
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(DARK_GOLD[0], DARK_GOLD[1], DARK_GOLD[2]);
  const verifyCode = internee.certificate_code || `MJ-CERT-${internee.id.slice(0, 8).toUpperCase()}`;
  doc.text(`Verification ID: ${verifyCode}`, w / 2, sigY + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
  doc.text(
    `Issued ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
    w / 2,
    sigY + 9.5,
    { align: 'center' }
  );

  const safeName = internee.full_name.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`${verifyCode}_${safeName}_Certificate.pdf`);
};
