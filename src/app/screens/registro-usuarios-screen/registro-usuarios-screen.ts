import { Component, inject, OnInit } from '@angular/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { AuthService } from '../../services/auth-service';
import { Location } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { AdministradoresService } from '../../services/administradores-service';
import { MaestrosService } from '../../services/maestros-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { RegistroAdmin } from '../../partials/registro-admin/registro-admin';
import { RegistroAlumnos } from '../../partials/registro-alumnos/registro-alumnos';
import { RegistroMaestros } from '../../partials/registro-maestros/registro-maestros';

@Component({
  selector: 'app-registro-usuarios-screen',
  imports: [
    ...SHARED_IMPORTS,
    RegistroAdmin,
    RegistroAlumnos,
    RegistroMaestros
  ],
  templateUrl: './registro-usuarios-screen.html',
  styleUrl: './registro-usuarios-screen.scss',
})
export class RegistroUsuariosScreen implements OnInit {
  //Realizamos la inyección de dependencias para los servicios que se utilizarán en el componente
  // Inyectamos el servicio de autenticación para manejar la sesión del usuario
  public authService: AuthService = inject(AuthService);
  private location = inject(Location)
  private route = inject(ActivatedRoute);
  private administradoresService = inject(AdministradoresService);
  private maestrosService = inject(MaestrosService);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);

  // Declarar variables globales que se utilizarán en el componente
  public editar: boolean = false;
  // JSON para almacenar los datos del usuario que se está registrando o editando
  public user: any = {};
  // ID del registro (administrador, maestro o alumno) que se edita
  public idUser: number = 0;


  //Banderas para el tipo de usuario
  public isAdmin:boolean = false;
  public isAlumno:boolean = false;
  public isMaestro:boolean = false;

  public tipo_user:string = "";
  public tipo:string = "registro-usuarios";
  public rol:string = "";

  constructor() {}

  ngOnInit(): void {
    // Si la ruta trae rol e ID (registro-usuarios/:rol/:id) la pantalla entra en modo edición
    const rol = this.route.snapshot.paramMap.get('rol');
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (rol && id) {
      this.editar = true;
      this.idUser = id;
      this.obtenerUsuarioPorID(rol, id);
    }
  }

  // Trae los datos del usuario y, cuando llegan, muestra el formulario correspondiente
  private obtenerUsuarioPorID(rol: string, id: number): void {
    let peticion: Observable<any>;
    if (rol === 'administrador') {
      peticion = this.administradoresService.obtenerAdminPorID(id);
    } else if (rol === 'maestro') {
      peticion = this.maestrosService.obtenerMaestroPorID(id);
    } else if (rol === 'alumno') {
      peticion = this.alumnosService.obtenerAlumnoPorID(id);
    } else {
      this.notificationService.error('Tipo de usuario no válido');
      this.goBack();
      return;
    }

    peticion.subscribe({
      next: (response) => {
        // Los datos de la cuenta vienen anidados en "user"; se aplanan para el formulario
        this.user = { ...response, ...response.user, id: response.id, tipo_usuario: rol };
        this.radioChange({ value: rol });
      },
      error: (error) => {
        this.notificationService.error(mensajeError(error, 'No se pudo obtener el usuario'));
        this.goBack();
      }
    });
  }

  public goBack(){
    this.location.back();
  }

  public radioChange(event: any) {
    if(event.value === "administrador"){
      this.isAdmin = true;
      this.isAlumno = false;
      this.isMaestro = false;
      this.tipo_user = "administrador";
    }else if (event.value === "alumno"){
      this.isAdmin = false;
      this.isAlumno = true;
      this.isMaestro = false;
      this.tipo_user = "alumno";
    }else if (event.value === "maestro"){
      this.isAdmin = false;
      this.isAlumno = false;
      this.isMaestro = true;
      this.tipo_user = "maestro";
    }
  }

}
