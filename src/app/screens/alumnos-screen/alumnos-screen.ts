import { Component, DestroyRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginator } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { catchError, filter, of, Subject, switchMap, tap } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { FiltrosListado } from '../../partials/filtros-listado/filtros-listado';
import { AuthService } from '../../services/auth-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { ConfirmarDialog, DatosConfirmacion } from '../../partials/confirmar-dialog/confirmar-dialog';
import { mensajeError } from '../../shared/mensaje-error';
import { AlumnoApi, ParamsListado } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-alumnos-screen',
  imports: [...SHARED_IMPORTS, PageHeader, FiltrosListado],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit {
  private authService = inject(AuthService);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;

  // Filtros de búsqueda (los emite <app-filtros-listado>) y orden actual de la tabla
  public filtros: ParamsListado = {};
  public orden: Sort = { active: '', direction: '' };

  // Cada emisión dispara una consulta; switchMap cancela la anterior si aún no terminó
  private consulta$ = new Subject<void>();

  public displayedColumns: string[] = [
    'matricula',
    'nombre',
    'email',
    'fecha_nacimiento',
    'curp',
    'rfc',
    'edad',
    'telefono',
    'ocupacion',
    'editar',
    'eliminar'
  ];

  public dataSource = new MatTableDataSource<AlumnoApi>([]);

  // La tabla está dentro de un @if, por eso el paginador se asigna cuando aparece en la vista
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    // Solo el administrador ve la columna para eliminar
    if (this.rol !== 'administrador') {
      this.displayedColumns = this.displayedColumns.filter((columna) => columna !== 'eliminar');
    }
    this.consulta$.pipe(
      tap(() => this.cargando = true),
      switchMap(() => this.alumnosService.obtenerListaAlumnos(this.armarParams()).pipe(
        catchError(() => {
          this.notificationService.error('No se pudo obtener la lista de alumnos');
          return of(null);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((response) => {
      this.cargando = false;
      if (response) {
        this.dataSource.data = response;
        // Con un resultado nuevo se regresa a la primera página
        this.dataSource.paginator?.firstPage();
      }
    });
    this.obtenerAlumnos();
  }

  // Pide la lista al backend con los filtros y el orden actuales
  public obtenerAlumnos(): void {
    this.consulta$.next();
  }

  public aplicarFiltros(filtros: ParamsListado): void {
    this.filtros = filtros;
    this.obtenerAlumnos();
  }

  // El ordenamiento lo hace el backend (?ordering=campo o ?ordering=-campo)
  public cambiarOrden(sort: Sort): void {
    this.orden = sort;
    this.obtenerAlumnos();
  }

  public get hayFiltros(): boolean {
    return Object.keys(this.filtros).length > 0;
  }

  private armarParams(): ParamsListado {
    const params: ParamsListado = { ...this.filtros };
    if (this.orden.active && this.orden.direction) {
      params['ordering'] = (this.orden.direction === 'desc' ? '-' : '') + this.orden.active;
    }
    return params;
  }

  // idAlumno identifica el registro; idUsuario es la cuenta asociada, que es la que se guarda en la sesión
  public goEditar(idAlumno: number, idUsuario: number): void {
    const userId = Number(this.authService.getUserId());

    if (this.rol === 'administrador' || (this.rol === 'alumno' && userId === idUsuario)) {
      this.router.navigate(['registro-usuarios', 'alumno', idAlumno]);
    } else {
      this.notificationService.error('No tienes permisos para editar este alumno');
    }
  }

  public delete(registro: AlumnoApi): void {
    // Solo el administrador puede eliminar alumnos (el backend también lo valida)
    if (this.rol !== 'administrador') {
      this.notificationService.error('No tienes permisos para eliminar este alumno');
      return;
    }

    const nombre = `${registro.user.first_name} ${registro.user.last_name}`;
    const data: DatosConfirmacion = {
      titulo: 'Eliminar alumno',
      mensaje: `¿Seguro que deseas eliminar a ${nombre}? Esta acción no se puede deshacer.`,
    };

    this.dialog.open(ConfirmarDialog, { data, width: '420px' }).afterClosed().pipe(
      filter((confirmado) => confirmado === true),
      switchMap(() => this.alumnosService.eliminarAlumno(registro.id)),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.notificationService.success('Alumno eliminado correctamente');
        this.obtenerAlumnos();
      },
      error: (error) => {
        this.notificationService.error(mensajeError(error, 'No se pudo eliminar el alumno'));
      }
    });
  }
}
