import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { catchError, of, switchMap } from 'rxjs';
import { MapPicker, Pin, pinColors } from '../../shared/map/map-picker';
import { Destination, DestinationKind, Point, Trip, eveningList } from './destination';
import { Van } from './van';
import { VansService } from './vans.service';

/** A van's start point, schools and offices, and the order of each trip. */
@Component({
  imports: [
    ReactiveFormsModule,
    MapPicker,
    MatButton,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
  ],
  selector: 'app-van-stops',
  templateUrl: './van-stops.html',
})
export class VanStops {
  readonly van = input.required<Van>();

  private readonly service = inject(VansService);

  /** Undefined while loading, null when it could not be read. */
  private readonly passengers = toSignal(
    toObservable(computed(() => this.van().id)).pipe(
      switchMap((id) => this.service.riders$(id).pipe(catchError(() => of(null)))),
    ),
  );

  protected readonly trips = computed(() => [
    { trip: 'morning' as Trip, title: 'Morning order', list: this.van().destinations },
    { trip: 'evening' as Trip, title: 'Evening order', list: eveningList(this.van().destinations) },
  ]);

  protected readonly form = new FormGroup({
    type: new FormControl<DestinationKind | 'start'>('school', { nonNullable: true }),
    label: new FormControl('', { nonNullable: true }),
  });
  protected readonly editing = signal<Destination | null>(null);
  protected readonly point = signal<Point | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly pins = computed((): Pin[] => {
    const { start, destinations } = this.van();
    const editing = this.editing()?.id;
    const point = this.point();
    // Numbered in morning order, leaving out the one being moved
    const pins: Pin[] = destinations
      .map((stop, index) => ({
        ...stop,
        mark: `${index + 1}`,
        title: stop.label,
        color: pinColors.stop,
      }))
      .filter((stop) => stop.id !== editing);
    if (start) pins.push({ ...start, mark: 'S', title: 'Start point', color: pinColors.start });
    if (point) pins.push({ ...point, mark: '+', title: 'New position', color: pinColors.moving });
    return pins;
  });

  protected edit(stop: Destination): void {
    this.editing.set(stop);
    this.point.set({ lat: stop.lat, lng: stop.lng });
    this.form.setValue({ type: stop.kind, label: stop.label });
    this.error.set(null);
  }

  protected cancel(): void {
    this.editing.set(null);
    this.point.set(null);
    this.error.set(null);
    this.form.reset();
  }

  protected save(): Promise<void> {
    const { type, label } = this.form.getRawValue();
    const point = this.point();
    const editing = this.editing();
    if (!point) return this.fail('Click the map to choose the position.');
    const { id: vanId, destinations } = this.van();

    if (type === 'start') {
      return this.write(() => this.service.setStart(vanId, point));
    }
    if (!label.trim()) return this.fail('Enter a name for the school or office.');

    const details = { label: label.trim(), kind: type, ...point };
    return this.write(() =>
      editing
        ? this.service.editDestination(vanId, editing.id, details)
        : this.service.addDestination(vanId, destinations, details),
    );
  }

  protected move(trip: Trip, id: string, step: -1 | 1): Promise<void> {
    const { id: vanId, destinations } = this.van();
    return this.write(() => this.service.moveDestination(vanId, destinations, trip, id, step));
  }

  protected remove(stop: Destination): Promise<void> {
    const passengers = this.passengers();
    if (!passengers) return this.fail('Passengers could not be checked. Try again.');
    if (passengers.some((rider) => rider.destinationId === stop.id)) {
      return this.fail(`Passengers travel to ${stop.label}, so it cannot be removed.`);
    }
    const { id: vanId, destinations } = this.van();
    return this.write(() => this.service.removeDestination(vanId, destinations, stop.id));
  }

  private fail(message: string): Promise<void> {
    this.error.set(message);
    return Promise.resolve();
  }

  private async write(save: () => Promise<void>): Promise<void> {
    try {
      const saved = save();
      this.cancel();
      await saved;
    } catch {
      this.error.set('Could not save. Try again.');
    }
  }
}
