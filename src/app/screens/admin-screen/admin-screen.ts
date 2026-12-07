import { Component, DestroyRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginator } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { catchError, of, Subject, switchMap, tap } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { FiltrosListado } from '../../partials/filtros-listado/filtros-listado';
import { EliminarUsuarioModal, DatosModalEliminar } from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';
import { AuthService } from '../../services/auth-service';
import { AdministradoresService } from '../../services/administradores-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AdministradorApi, ParamsListado } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-admin-screen',
  imports: [...SHARED_IMPORTS, PageHeader, FiltrosListado],
  templateUrl: './admin-screen.html',
  styleUrl: './admin-screen.scss',
})
export class AdminScreen implements OnInit {
  private authService = inject(AuthService);
  private administradoresService = inject(AdministradoresService);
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
    'clave_admin',
    'nombre',
    'email',
    'rfc',
    'ocupacion',
    'editar',
    'eliminar'
  ];

  public dataSource = new MatTableDataSource<AdministradorApi>([]);

  // La tabla está dentro de un @if, por eso el paginador se asigna cuando aparece en la vista
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }

  ngOnInit(): void {
    // El nombre y el rol se toman de las cookies de sesión guardadas al iniciar sesión
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    this.consulta$.pipe(
      tap(() => this.cargando = true),
      switchMap(() => this.administradoresService.obtenerListaAdmins(this.armarParams()).pipe(
        catchError(() => {
          this.notificationService.error('No se pudo obtener la lista de administradores');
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
    // Se obtiene la lista de administradores al cargar la pantalla
    this.obtenerAdmins();
  }

  // Pide la lista al backend con los filtros y el orden actuales
  public obtenerAdmins(): void {
    this.consulta$.next();
  }

  public aplicarFiltros(filtros: ParamsListado): void {
    this.filtros = filtros;
    this.obtenerAdmins();
  }

  // El ordenamiento lo hace el backend (?ordering=campo o ?ordering=-campo)
  public cambiarOrden(sort: Sort): void {
    this.orden = sort;
    this.obtenerAdmins();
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

  // Redirige al formulario de registro en modo edición para el administrador seleccionado
  public goEditar(idUser: number): void {
    this.router.navigate(['registro-usuarios', 'administrador', idUser]);
  }

  // Abre el modal de confirmación; el modal es quien desactiva al administrador (PATCH)
  public delete(idAdmin: number, idUsuario: number, nombre: string): void {
    // Un administrador no puede desactivar su propia cuenta porque se quedaría sin acceso
    if (idUsuario === Number(this.authService.getUserId())) {
      this.notificationService.error('No puedes eliminar tu propia cuenta de administrador');
      return;
    }

    this.dialog.open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
      data: { id: idAdmin, rol: 'administrador', nombre },
      panelClass: 'modal-eliminar',
      width: '420px',
      maxWidth: '92vw',
      autoFocus: 'dialog',
    }).afterClosed().subscribe((eliminado) => {
      if (eliminado) {
        this.notificationService.success('Administrador eliminado correctamente');
        this.obtenerAdmins();
      }
    });
  }
}
