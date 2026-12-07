import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ErrorsService } from './tools/errors-service';
import { ValidatorService } from './tools/validator-service';
import { AdministradorApi, DatosAdministrador, ErroresFormulario, ParamsListado } from '../interfaces/usuarios.interfaces';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdministradoresService {
  //Inyectar los servicios para validaciones y errores
  private http = inject(HttpClient);
  private validatorService = inject(ValidatorService);
  private errorService = inject(ErrorsService);

  //Método para definir el esquema de validación para los datos del administrador
  public esquemaAdmin(): DatosAdministrador {
    return {
      rol: '',
      clave_admin: '',
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      confirmar_password: '',
      telefono: '',
      rfc: '',
      edad: 0,
      ocupacion: ''
    };
  }

  public validarAdmin(data: DatosAdministrador, editar: boolean): ErroresFormulario {

    // Lógica de validación para los datos del administrador
    const error: ErroresFormulario = {};

    //Validaciones
    if(!this.validatorService.required(data["clave_admin"])){
      error["clave_admin"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["first_name"])){
      error["first_name"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["last_name"])){
      error["last_name"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["email"])){
      error["email"] = this.errorService.required;
    }else if(!this.validatorService.max(data["email"], 40)){
      error["email"] = this.errorService.max(40);
    }else if (!this.validatorService.email(data['email'])) {
      error['email'] = this.errorService.email;
    }

    if(!editar){
      if(!this.validatorService.required(data["password"])){
        error["password"] = this.errorService.required;
      }

      if(!this.validatorService.required(data["confirmar_password"])){
        error["confirmar_password"] = this.errorService.required;
      }
    }

    if(!this.validatorService.required(data["rfc"])){
      error["rfc"] = this.errorService.required;
    }else if(!this.validatorService.min(data["rfc"], 12)){
      error["rfc"] = this.errorService.min(12);
    }else if(!this.validatorService.max(data["rfc"], 13)){
      error["rfc"] = this.errorService.max(13);
    }

    if(!this.validatorService.required(data["edad"])){
      error["edad"] = this.errorService.required;
    }else if(!this.validatorService.numeric(data["edad"])){
      error["edad"] = "El formato es solo números";
    }else if(data["edad"]<18){
      error["edad"] = "La edad debe ser mayor o igual a 18";
    }

    if(!this.validatorService.required(data["telefono"])){
      error["telefono"] = this.errorService.required;
    }

    if(!this.validatorService.required(data["ocupacion"])){
      error["ocupacion"] = this.errorService.required;
    }

    //Return JSON con los errores encontrados, si no hay errores el JSON estará vacío
    return error;
  }

  // Método para registrar un nuevo administrador en la base de datos
  // Creamos la función con la endpint de la API y el método POST para enviar los datos del administrador al backend
  public registrarAdmin(data: DatosAdministrador): Observable<unknown> {
    // Llamada al endpoint de la API directamente en el return para registrar un nuevo administrador
    return this.http.post<unknown>(`${environment.url_api}/admin/`, data);
  }

  // Método para obtener la lista de administradores desde la base de datos
  public obtenerListaAdmins(params: ParamsListado = {}): Observable<AdministradorApi[]> {
    // params agrega ?search=, ?ordering=, filtros, etc. Los vacíos no se envían
    return this.http.get<AdministradorApi[]>(`${environment.url_api}/lista-admins/`, { params });
  }

  // Obtiene un administrador por su ID (el del registro de administrador, no el de la cuenta)
  public obtenerAdminPorID(id: number): Observable<AdministradorApi> {
    return this.http.get<AdministradorApi>(`${environment.url_api}/admin/`, { params: { id } });
  }

  // Actualiza los datos de un administrador; el ID va en el cuerpo
  public actualizarAdmin(id: number, data: DatosAdministrador): Observable<unknown> {
    return this.http.put<unknown>(`${environment.url_api}/admin/`, { ...data, id });
  }

  // "Eliminar" un administrador: el backend desactiva su cuenta en lugar de borrarla
  public eliminarAdmin(id: number): Observable<unknown> {
    return this.http.delete<unknown>(`${environment.url_api}/admin/`, { params: { id } });
  }
}
