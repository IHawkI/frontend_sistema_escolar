import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { ErroresFormulario, RegistroAlumno } from '../../interfaces/usuarios.interfaces';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';

@Component({
  selector: 'app-registro-alumnos',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit {
  @Input() rol: string = '';
  // Modo edición: el formulario se llena con los datos del alumno con id "idUser"
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  private location = inject(Location);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);

  public alumno: RegistroAlumno = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  // Evita envíos duplicados y deshabilita el formulario mientras se cargan los datos
  public enviando: boolean = false;
  public cargando: boolean = false;

  // Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  // Fecha que muestra el datepicker; el valor que se envía se guarda en alumno.fecha_nacimiento
  public fechaVisual: Date | null = null;

  ngOnInit(): void {
    this.alumno.rol = this.rol || 'alumno';

    if (this.editar) {
      this.cargarAlumno();
    }
  }

  // Obtiene los datos del alumno por su id y los muestra en el formulario
  private cargarAlumno(): void {
    this.cargando = true;
    this.alumnosService.obtenerAlumnoPorID(this.idUser).subscribe({
      next: (response) => {
        const fecha = this.parsearFecha(response.fecha_nacimiento);
        this.alumno = {
          ...this.alumno,
          matricula: String(response.matricula ?? ''),
          first_name: response.user?.first_name ?? '',
          last_name: response.user?.last_name ?? '',
          email: response.user?.email ?? '',
          fecha_nacimiento: fecha,
          curp: response.curp ?? '',
          rfc: response.rfc ?? '',
          edad: response.edad ?? null,
          telefono: response.telefono ?? '',
          ocupacion: response.ocupacion ?? '',
        };
        this.fechaVisual = fecha;
        this.cargando = false;
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(mensajeError(error, 'No se pudieron obtener los datos del alumno'));
        this.regresar();
      }
    });
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public registrar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
    const data = {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: this.formatearFecha(this.alumno.fecha_nacimiento as Date),
    };

    this.enviando = true;
    this.alumnosService.registrarAlumno(data).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      }
    });
  }

  public actualizar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, this.editar);
    if (Object.keys(this.errors).length > 0) {
      return;
    }

    const data = {
      ...this.alumno,
      password: '',
      confirmar_password: '',
      fecha_nacimiento: this.formatearFecha(this.alumno.fecha_nacimiento as Date),
    };

    this.enviando = true;
    this.alumnosService.actualizarAlumno(this.idUser, data).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el alumno'));
      }
    });
  }

  // Se ejecuta al elegir una fecha en el calendario o al escribirla en el campo
  public changeFecha(event: MatDatepickerInputEvent<Date>): void {
    this.alumno.fecha_nacimiento = event.value;
  }

  public soloLetras(event: KeyboardEvent): void {
    // Permite letras, incluidas las acentuadas y la ñ, y espacios
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  // Convierte "YYYY-MM-DD..." del backend a una fecha local (evita el desfase de un día por zona horaria)
  private parsearFecha(valor: string | null | undefined): Date | null {
    if (!valor) {
      return null;
    }
    const [anio, mes, dia] = valor.substring(0, 10).split('-').map(Number);
    return new Date(anio, mes - 1, dia);
  }

  private formatearFecha(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
