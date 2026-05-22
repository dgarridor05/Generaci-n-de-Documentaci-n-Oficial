import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { jsPDF } from 'jspdf';
import { SEAL_B64 } from './seal';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);

  misionForm!: FormGroup;
  previewUrl: SafeResourceUrl | null = null;

  ngOnInit() {
    this.misionForm = this.fb.group({
      codigo: ['MSN-001', [Validators.required, Validators.pattern('^MSN-\\d{3,4}$')]],
      rango: ['A', Validators.required],
      encargado: ['Kakashi Hatake', [Validators.required, Validators.minLength(3)]],
      objetivo: [
        'Infiltración en la guarida enemiga para recuperar el pergamino robado. La misión requiere sigilo absoluto y evitar el combate directo en medida de lo posible.',
        [Validators.required, Validators.minLength(10)]
      ]
    });

    this.misionForm.valueChanges.subscribe(() => {
      if (this.misionForm.valid) {
        this.generarPDF('preview');
      }
    });

    this.generarPDF('preview');
  }

  generarPDF(modo: 'preview' | 'download' = 'preview') {
    if (this.misionForm.invalid && modo === 'download') {
      alert('El formulario contiene errores. Por favor, revíselo antes de descargar.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4'
    });

    this.dibujarDocumento(doc);

    if (modo === 'preview') {
      const dataUri = doc.output('datauristring');
      this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(dataUri);
    } else {
      const codigo = this.misionForm.get('codigo')?.value || 'mision';
      doc.save(`${codigo}.pdf`);
    }
  }

  private dibujarDocumento(doc: jsPDF) {
    const { codigo, rango, encargado, objetivo } = this.misionForm.value;
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    
    const dibujarFondoYMarco = () => {
      doc.setFillColor(244, 238, 224);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      doc.setDrawColor(90, 60, 40);
      doc.setLineWidth(2);
      doc.rect(margin, margin, pageWidth - margin * 2, pageHeight - margin * 2);
      
      doc.setLineWidth(0.5);
      doc.rect(margin + 2, margin + 2, pageWidth - (margin + 2) * 2, pageHeight - (margin + 2) * 2);
    };

    dibujarFondoYMarco();

    doc.setFont('times', 'bold');
    doc.setFontSize(28);
    doc.setTextColor(60, 30, 20);
    doc.text('PERGAMINO DE MISIÓN', pageWidth / 2, 40, { align: 'center' });
    
    doc.setLineWidth(0.5);
    doc.line(pageWidth / 2 - 50, 45, pageWidth / 2 + 50, 45);

    doc.setFontSize(14);
    doc.setFont('times', 'normal');
    
    let currentY = 65;
    doc.text(`CÓDIGO DE MISIÓN: ${codigo}`, margin + 10, currentY);
    currentY += 12;
    
    doc.text(`RANGO: `, margin + 10, currentY);
    if (rango === 'S') {
      doc.setTextColor(200, 0, 0);
      doc.setFont('times', 'bold');
    }
    doc.text(`${rango}`, margin + 35, currentY);
    doc.setTextColor(60, 30, 20);
    doc.setFont('times', 'normal');
    
    currentY += 12;
    doc.text(`ENCARGADO: ${encargado}`, margin + 10, currentY);
    
    currentY += 20;
    
    doc.setFontSize(16);
    doc.setFont('times', 'bold');
    doc.text('DESCRIPCIÓN DEL OBJETIVO:', margin + 10, currentY);
    
    currentY += 10;
    doc.setFontSize(14);
    doc.setFont('times', 'normal');
    doc.setTextColor(40, 40, 40);

    const maxWidth = pageWidth - (margin * 2) - 20;
    const lineasObjetivo = doc.splitTextToSize(objetivo || '', maxWidth);

    for (let i = 0; i < lineasObjetivo.length; i++) {
      if (currentY > pageHeight - margin - 20) {
        doc.addPage();
        dibujarFondoYMarco();
        currentY = margin + 20;
        doc.setFontSize(14);
        doc.setFont('times', 'normal');
        doc.setTextColor(40, 40, 40);
      }
      doc.text(lineasObjetivo[i], margin + 10, currentY);
      currentY += 8;
    }

    if (rango === 'S') {
      const sealSize = 40;
      const totalPages = doc.getNumberOfPages();
      doc.setPage(totalPages);
      doc.addImage(SEAL_B64, 'PNG', pageWidth - margin - sealSize - 10, pageHeight - margin - sealSize - 10, sealSize, sealSize);
    }
  }
}
