import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { catchError, map, of } from 'rxjs';
import { Org } from './org';
import { OrgsService } from './orgs.service';

@Component({
  imports: [ReactiveFormsModule, MatButton, MatError, MatFormField, MatInput, MatLabel],
  selector: 'app-org-list',
  templateUrl: './org-list.html',
})
export class OrgList {
  private readonly service = inject(OrgsService);

  /** Undefined while loading, null when it could not be read. */
  protected readonly orgs = toSignal(
    this.service.orgs$.pipe(
      map((orgs) => orgs.filter((org) => org.type === 'company')),
      catchError(() => of(null)),
    ),
  );
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly editing = signal<Org | null>(null);
  protected readonly error = signal<string | null>(null);

  protected edit(org: Org): void {
    this.editing.set(org);
    this.form.setValue({ name: org.name });
  }

  protected cancel(directive: FormGroupDirective): void {
    this.editing.set(null);
    directive.resetForm();
  }

  protected async submit(directive: FormGroupDirective): Promise<void> {
    const name = this.form.getRawValue().name.trim();
    if (!name) return;

    const editing = this.editing();
    this.error.set(null);
    try {
      const saved = editing ? this.service.rename(editing.id, name) : this.service.add(name);
      this.cancel(directive);
      await saved;
    } catch {
      this.error.set('Could not save. Try again.');
    }
  }
}
