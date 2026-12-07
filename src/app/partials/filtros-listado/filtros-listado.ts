import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { ParamsListado } from '../../interfaces/usuarios.interfaces';

// Barra de búsqueda y filtros reutilizable para las tablas de administradores, maestros y alumnos.
// Emite (filtrosChange) un objeto con solo los filtros que tienen valor, listo para mandarlo como query params.
@Component({
  selector: 'app-filtros-listado',
  imports: [...SHARED_IMPORTS],
  templateUrl: './filtros-listado.html',
  styleUrl: './filtros-listado.scss',
})
export class FiltrosListado implements OnInit, OnDestroy {
  // Texto del buscador general (?search=)
  @Input() placeholderBusqueda: string = 'Buscar por nombre, correo...';
  // Filtro de texto adicional propio de cada pantalla (ej. ocupacion, area_investigacion)
  @Input() filtroExtraParam: string = '';
  @Input() filtroExtraLabel: string = '';
  // Los maestros no capturan edad, por eso el rango se puede ocultar
  @Input() mostrarEdad: boolean = true;

  @Output() filtrosChange = new EventEmitter<ParamsListado>();

  public form = new FormGroup({
    search: new FormControl<string>('', { nonNullable: true }),
    extra: new FormControl<string>('', { nonNullable: true }),
    edad_min: new FormControl<number | null>(null),
    edad_max: new FormControl<number | null>(null),
  });

  private sub?: Subscription;

  ngOnInit(): void {
    // Se espera a que el usuario deje de escribir para no pedir datos en cada tecla
    this.sub = this.form.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
    ).subscribe(() => this.filtrosChange.emit(this.armarParams()));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  public get hayFiltros(): boolean {
    return Object.keys(this.armarParams()).length > 0;
  }

  public limpiar(): void {
    this.form.reset({ search: '', extra: '', edad_min: null, edad_max: null });
  }

  // Solo se incluyen los campos con valor
  private armarParams(): ParamsListado {
    const { search, extra, edad_min, edad_max } = this.form.getRawValue();
    const params: ParamsListado = {};
    if (search.trim()) params['search'] = search.trim();
    if (this.filtroExtraParam && extra.trim()) params[this.filtroExtraParam] = extra.trim();
    if (this.mostrarEdad) {
      if (edad_min !== null && `${edad_min}` !== '') params['edad_min'] = edad_min;
      if (edad_max !== null && `${edad_max}` !== '') params['edad_max'] = edad_max;
    }
    return params;
  }
}
