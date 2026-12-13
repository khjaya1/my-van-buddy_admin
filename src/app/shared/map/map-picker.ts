import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LayerGroup, Map, divIcon, layerGroup, map, marker, tileLayer } from 'leaflet';

export interface Pin {
  lat: number;
  lng: number;
  /** Short text on the pin. */
  mark: string;
  title: string;
}

/** Sri Lanka, until there is a pin to show. */
const fallbackCentre: [number, number] = [7.87, 80.77];

/** An OpenStreetMap map that shows pins and reports clicks. */
@Component({
  selector: 'app-map-picker',
  template: '<div #host class="map"></div>',
  styles: `
    .map {
      height: 22rem;
      max-width: 40rem;
      isolation: isolate;
    }
  `,
})
export class MapPicker {
  readonly pins = input<Pin[]>([]);
  readonly picked = output<{ lat: number; lng: number }>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly ready = signal<{ map: Map; layer: LayerGroup } | null>(null);
  private centred = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = map(this.host().nativeElement).setView(fallbackCentre, 7);
      tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(view);
      view.on('click', ({ latlng }) => this.picked.emit({ lat: latlng.lat, lng: latlng.lng }));
      destroyRef.onDestroy(() => view.remove());
      this.ready.set({ map: view, layer: layerGroup().addTo(view) });
    });

    effect(() => {
      const ready = this.ready();
      const pins = this.pins();
      if (!ready) return;

      ready.layer.clearLayers();
      for (const pin of pins) {
        const icon = document.createElement('span');
        icon.textContent = pin.mark;
        marker([pin.lat, pin.lng], {
          title: pin.title,
          icon: divIcon({ html: icon, className: 'map-pin', iconSize: [28, 28] }),
        }).addTo(ready.layer);
      }
      // Only once, so the view does not jump while the user is working
      if (!this.centred && pins.length) {
        this.centred = true;
        ready.map.fitBounds(
          pins.map((pin): [number, number] => [pin.lat, pin.lng]),
          { maxZoom: 15, padding: [30, 30] },
        );
      }
    });
  }
}
