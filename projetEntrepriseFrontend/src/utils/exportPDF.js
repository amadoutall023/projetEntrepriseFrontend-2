import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Configuration du PDF
const PDF_CONFIG = {
  pageWidth: 210,
  pageHeight: 297,
  margin: 20,
  primaryColor: [99, 102, 241], // Indigo
  secondaryColor: [30, 41, 59], // Slate
  accentColor: [245, 158, 11], // Amber
};

// Fonction utilitaire pour formater les montants
const formatAmount = (amount) => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XAF',
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

// Fonction utilitaire pour formater les dates
const formatDate = (date) => {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Fonction pour ajouter l'en-tête de l'entreprise
const addCompanyHeader = (doc, companyName = 'Entreprise XYZ') => {
  doc.setFontSize(20);
  doc.setTextColor(...PDF_CONFIG.primaryColor);
  doc.text(companyName, PDF_CONFIG.margin, 30);

  doc.setFontSize(12);
  doc.setTextColor(...PDF_CONFIG.secondaryColor);
  doc.text('Système de Gestion RH', PDF_CONFIG.margin, 40);

  // Ligne de séparation
  doc.setDrawColor(...PDF_CONFIG.primaryColor);
  doc.setLineWidth(0.5);
  doc.line(PDF_CONFIG.margin, 50, PDF_CONFIG.pageWidth - PDF_CONFIG.margin, 50);
};

// Fonction pour générer un bulletin de paie
export const generatePayslipPDF = (payslipData) => {
   const doc = new jsPDF();

   // En-tête
   addCompanyHeader(doc, 'Entreprise XYZ');

   // Titre du document
   doc.setFontSize(16);
   doc.setTextColor(...PDF_CONFIG.secondaryColor);
   doc.text('BULLETIN DE PAIE', PDF_CONFIG.pageWidth / 2, 70, { align: 'center' });

   let yPosition = 90;

   // Mapping des données (même logique que dans Payslips.jsx)
   const employee = payslipData.employe || payslipData.employee;
   const employeeName = employee ?
     `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() :
     'N/A';

   const payRun = payslipData.cyclePaie || payslipData.payRun;
   const period = payRun ?
     `${payRun.mois || payRun.month || 'N/A'}/${payRun.annee || payRun.year || 'N/A'}` :
     'N/A';

   const grossSalary = payslipData.salaireBrut || payslipData.grossSalary || payslipData.montantTotal || payslipData.totalAmount || 0;
   const netSalary = payslipData.salaireNet || payslipData.netSalary || 0;
   const deductions = payslipData.deductions || 0;
   const status = payslipData.statut || payslipData.status || 'en_attente';
   const generatedDate = payslipData.dateGeneration || payslipData.generatedDate || payslipData.creeLe || payslipData.createdAt;

   // Informations générales
   doc.setFontSize(12);
   doc.setTextColor(...PDF_CONFIG.secondaryColor);

   doc.text('Informations générales', PDF_CONFIG.margin, yPosition);
   yPosition += 10;

   doc.setFontSize(10);
   const generalInfo = [
     ['Employé:', employeeName],
     ['Période:', period],
     ['Date de génération:', formatDate(generatedDate)],
     ['Statut:', status === 'generated' || status === 'GENERE' ? 'Généré' :
                status === 'en_attente' || status === 'PENDING' ? 'En attente' : status]
   ];

   generalInfo.forEach(([label, value]) => {
     doc.text(`${label} ${value}`, PDF_CONFIG.margin + 10, yPosition);
     yPosition += 8;
   });

   yPosition += 10;

   // Détails financiers
   doc.setFontSize(12);
   doc.setTextColor(...PDF_CONFIG.secondaryColor);
   doc.text('Détails financiers', PDF_CONFIG.margin, yPosition);
   yPosition += 10;

   doc.setFontSize(10);
   const financialInfo = [
     ['Salaire brut:', formatAmount(grossSalary)],
     ['Déductions totales:', formatAmount(deductions)],
     ['Salaire net:', formatAmount(netSalary)]
   ];

   financialInfo.forEach(([label, value]) => {
     doc.text(`${label} ${value}`, PDF_CONFIG.margin + 10, yPosition);
     yPosition += 8;
   });

   yPosition += 10;

   // Répartition des déductions
   doc.setFontSize(12);
   doc.setTextColor(...PDF_CONFIG.secondaryColor);
   doc.text('Répartition des déductions', PDF_CONFIG.margin, yPosition);
   yPosition += 10;

   const cnss = grossSalary * 0.055;
   const irpp = deductions - cnss;

   doc.setFontSize(10);
   const deductionsBreakdown = [
     ['CNSS (5.5%):', formatAmount(cnss)],
     ['IRPP (estimé):', formatAmount(irpp)],
     ['Total déductions:', formatAmount(deductions)]
   ];

   deductionsBreakdown.forEach(([label, value]) => {
     doc.text(`${label} ${value}`, PDF_CONFIG.margin + 10, yPosition);
     yPosition += 8;
   });

  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('Document généré automatiquement par le système RH', PDF_CONFIG.pageWidth / 2, pageHeight - 20, { align: 'center' });
  doc.text(`Date: ${formatDate(new Date())}`, PDF_CONFIG.pageWidth / 2, pageHeight - 10, { align: 'center' });

  // Téléchargement
  doc.save(`bulletin-paie-${payslipData.id || 'unknown'}.pdf`);
};

// Fonction pour générer un reçu de paiement
export const generatePaymentReceiptPDF = (paymentData) => {
  const doc = new jsPDF();

  // En-tête
  addCompanyHeader(doc, 'Entreprise XYZ');

  // Titre du document
  doc.setFontSize(16);
  doc.setTextColor(...PDF_CONFIG.secondaryColor);
  doc.text('REÇU DE PAIEMENT', PDF_CONFIG.pageWidth / 2, 70, { align: 'center' });

  let yPosition = 90;

  // Informations du paiement
  doc.setFontSize(12);
  doc.setTextColor(...PDF_CONFIG.secondaryColor);
  doc.text('Informations du paiement', PDF_CONFIG.margin, yPosition);
  yPosition += 10;

  doc.setFontSize(10);
  const paymentInfo = [
    ['Numéro de reçu:', paymentData.id || 'N/A'],
    ['Date du paiement:', formatDate(paymentData.createdAt || paymentData.date)],
    ['Montant payé:', formatAmount(paymentData.amount || paymentData.montant)],
    ['Méthode de paiement:', getPaymentMethodLabel(paymentData.method || paymentData.methode)],
    ['Référence:', paymentData.reference || 'N/A']
  ];

  paymentInfo.forEach(([label, value]) => {
    doc.text(`${label} ${value}`, PDF_CONFIG.margin + 10, yPosition);
    yPosition += 8;
  });

  yPosition += 10;

  // Informations sur le destinataire
  if (paymentData.employee || paymentData.employe) {
    doc.setFontSize(12);
    doc.setTextColor(...PDF_CONFIG.secondaryColor);
    doc.text('Destinataire', PDF_CONFIG.margin, yPosition);
    yPosition += 10;

    const employee = paymentData.employee || paymentData.employe;
    doc.setFontSize(10);
    const recipientInfo = [
      ['Nom:', `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim()],
      ['Poste:', employee.poste || employee.position || 'N/A']
    ];

    recipientInfo.forEach(([label, value]) => {
      doc.text(`${label} ${value}`, PDF_CONFIG.margin + 10, yPosition);
      yPosition += 8;
    });
  }

  // Notes
  if (paymentData.notes) {
    yPosition += 10;
    doc.setFontSize(12);
    doc.setTextColor(...PDF_CONFIG.secondaryColor);
    doc.text('Notes', PDF_CONFIG.margin, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    const notes = doc.splitTextToSize(paymentData.notes, 150);
    doc.text(notes, PDF_CONFIG.margin + 10, yPosition);
  }

  // Signature
  yPosition += 40;
  doc.setFontSize(10);
  doc.text('Signature:', PDF_CONFIG.margin, yPosition);
  doc.line(PDF_CONFIG.margin + 25, yPosition + 2, PDF_CONFIG.margin + 80, yPosition + 2);

  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('Document généré automatiquement par le système RH', PDF_CONFIG.pageWidth / 2, pageHeight - 20, { align: 'center' });
  doc.text(`Date: ${formatDate(new Date())}`, PDF_CONFIG.pageWidth / 2, pageHeight - 10, { align: 'center' });

  // Téléchargement
  doc.save(`recu-paiement-${paymentData.id || 'unknown'}.pdf`);
};

// Fonction pour générer une liste des paiements
export const generatePaymentsListPDF = (paymentsData) => {
  const doc = new jsPDF();

  // En-tête
  addCompanyHeader(doc, 'Entreprise XYZ');

  // Titre du document
  doc.setFontSize(16);
  doc.setTextColor(...PDF_CONFIG.secondaryColor);
  doc.text('LISTE DES PAIEMENTS', PDF_CONFIG.pageWidth / 2, 70, { align: 'center' });

  // Tableau des paiements
  const tableColumns = ['Date', 'Employé', 'Montant', 'Méthode', 'Référence'];
  const tableRows = paymentsData.map(payment => [
    formatDate(payment.createdAt || payment.date),
    getEmployeeName(payment.employee || payment.employe),
    formatAmount(payment.amount || payment.montant),
    getPaymentMethodLabel(payment.method || payment.methode),
    payment.reference || '-'
  ]);

  doc.autoTable({
    head: [tableColumns],
    body: tableRows,
    startY: 90,
    styles: {
      fontSize: 8,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: PDF_CONFIG.primaryColor,
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('Document généré automatiquement par le système RH', PDF_CONFIG.pageWidth / 2, pageHeight - 20, { align: 'center' });
  doc.text(`Date: ${formatDate(new Date())}`, PDF_CONFIG.pageWidth / 2, pageHeight - 10, { align: 'center' });

  // Téléchargement
  doc.save('liste-paiements.pdf');
};

// Fonctions utilitaires
const getPaymentMethodLabel = (method) => {
  const methods = {
    'ESPECES': 'Espèces',
    'VIREMENT': 'Virement bancaire',
    'MOBILE_MONEY': 'Mobile Money',
    'CHEQUE': 'Chèque'
  };
  return methods[method] || method || 'N/A';
};

const getEmployeeName = (employee) => {
  if (!employee) return 'N/A';
  return `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() || 'N/A';
};

// Fonction pour générer tous les bulletins d'un cycle en un seul PDF
export const generatePayrunPayslipsPDF = (payslips, cycleName = 'Cycle de paie') => {
  const doc = new jsPDF();

  // En-tête du document
  addCompanyHeader(doc, 'Entreprise XYZ');

  // Titre principal
  doc.setFontSize(18);
  doc.setTextColor(...PDF_CONFIG.secondaryColor);
  doc.text(`${cycleName} - Bulletins de paie`, PDF_CONFIG.pageWidth / 2, 70, { align: 'center' });

  doc.setFontSize(12);
  doc.text(`Nombre d'employés: ${payslips.length}`, PDF_CONFIG.pageWidth / 2, 85, { align: 'center' });

  let yPosition = 100;

  // Générer un bulletin pour chaque employé
  payslips.forEach((payslip, index) => {
    // Si ce n'est pas le premier bulletin, ajouter une nouvelle page
    if (index > 0) {
      doc.addPage();
      yPosition = 30;
    }

    // Mapping des données (même logique que dans Payslips.jsx)
    const employee = payslip.employe || payslip.employee;
    const employeeName = employee ?
      `${employee.prenom || employee.firstName || ''} ${employee.nom || employee.lastName || ''}`.trim() :
      'N/A';

    const payRun = payslip.cyclePaie || payslip.payRun;
    const period = payRun ?
      `${payRun.mois || payRun.month || 'N/A'}/${payRun.annee || payRun.year || 'N/A'}` :
      'N/A';

    const grossSalary = payslip.salaireBrut || payslip.grossSalary || payslip.montantTotal || payslip.totalAmount || 0;
    const netSalary = payslip.salaireNet || payslip.netSalary || 0;
    const deductions = payslip.deductions || 0;
    const status = payslip.statut || payslip.status || 'en_attente';
    const generatedDate = payslip.dateGeneration || payslip.generatedDate || payslip.creeLe || payslip.createdAt;

    // En-tête du bulletin individuel
    doc.setFontSize(14);
    doc.setTextColor(...PDF_CONFIG.primaryColor);
    doc.text('BULLETIN DE PAIE INDIVIDUEL', PDF_CONFIG.pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    // Ligne de séparation
    doc.setDrawColor(...PDF_CONFIG.primaryColor);
    doc.setLineWidth(0.3);
    doc.line(20, yPosition, PDF_CONFIG.pageWidth - 20, yPosition);
    yPosition += 10;

    // Informations générales
    doc.setFontSize(11);
    doc.setTextColor(...PDF_CONFIG.secondaryColor);
    doc.text('Informations générales', 20, yPosition);
    yPosition += 8;

    doc.setFontSize(9);
    const generalInfo = [
      ['Employé:', employeeName],
      ['Période:', period],
      ['Date de génération:', formatDate(generatedDate)],
      ['Statut:', status === 'generated' || status === 'GENERE' ? 'Généré' :
                 status === 'en_attente' || status === 'PENDING' ? 'En attente' : status]
    ];

    generalInfo.forEach(([label, value]) => {
      doc.text(`${label} ${value}`, 25, yPosition);
      yPosition += 6;
    });

    yPosition += 8;

    // Détails financiers
    doc.setFontSize(11);
    doc.setTextColor(...PDF_CONFIG.secondaryColor);
    doc.text('Détails financiers', 20, yPosition);
    yPosition += 8;

    doc.setFontSize(9);
    const cnss = grossSalary * 0.055;
    const irpp = deductions - cnss;

    const financialInfo = [
      ['Salaire brut:', formatAmount(grossSalary)],
      ['Déductions totales:', formatAmount(deductions)],
      ['Salaire net:', formatAmount(netSalary)]
    ];

    financialInfo.forEach(([label, value]) => {
      doc.text(`${label} ${value}`, 25, yPosition);
      yPosition += 6;
    });

    yPosition += 8;

    // Répartition des déductions
    doc.setFontSize(11);
    doc.setTextColor(...PDF_CONFIG.secondaryColor);
    doc.text('Répartition des déductions', 20, yPosition);
    yPosition += 8;

    doc.setFontSize(9);
    const deductionsBreakdown = [
      ['CNSS (5.5%):', formatAmount(cnss)],
      ['IRPP (estimé):', formatAmount(irpp)],
      ['Total déductions:', formatAmount(deductions)]
    ];

    deductionsBreakdown.forEach(([label, value]) => {
      doc.text(`${label} ${value}`, 25, yPosition);
      yPosition += 6;
    });

    // Ligne de séparation finale pour ce bulletin
    yPosition += 15;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.2);
    doc.line(20, yPosition, PDF_CONFIG.pageWidth - 20, yPosition);
  });

  // Pied de page du document complet
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text(`Page ${i} sur ${pageCount}`, PDF_CONFIG.pageWidth / 2, doc.internal.pageSize.height - 10, { align: 'center' });
    doc.text('Document généré automatiquement par le système RH', PDF_CONFIG.pageWidth / 2, doc.internal.pageSize.height - 20, { align: 'center' });
  }

  // Téléchargement
  doc.save(`${cycleName.replace(/\s+/g, '_')}_bulletins_complets.pdf`);
};

// Fonctions de compatibilité
export const downloadPDF = (data, filename) => {
  console.log('Téléchargement PDF:', filename, data);
  // Cette fonction est maintenue pour compatibilité
};