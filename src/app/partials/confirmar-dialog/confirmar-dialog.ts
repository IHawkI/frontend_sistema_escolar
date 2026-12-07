import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

// Datos que recibe el diálogo de confirmación
export interface DatosConfirmacion {
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
}

// Diálogo genérico de confirmación. Se cierra con true si el usuario confirma
@Component({
  selector: 'app-confirmar-dialog',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './confirmar-dialog.html',
})
export class ConfirmarDialog {
  public data: DatosConfirmacion = inject(MAT_DIALOG_DATA);
}
