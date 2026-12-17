import { Component, computed, inject, signal } from '@angular/core';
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
import { CreatedAccount } from '../accounts/account-form';
import { AccountsService } from '../accounts/accounts.service';
import { ManagerForm } from './manager-form';
import { Org } from './org';
import { OrgsService } from './orgs.service';

@Component({
  imports: [
    ReactiveFormsModule,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    ManagerForm,
  ],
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
  private readonly accounts = toSignal(
    inject(AccountsService).accounts$.pipe(catchError(() => of([]))),
  );
  /** Manager names by organisation id. */
  protected readonly managers = computed(() => {
    const names: Record<string, string> = {};
    for (const { role, orgId, name, active } of this.accounts() ?? []) {
      if (role !== 'manager' || !orgId || !active) continue;
      names[orgId] = names[orgId] ? `${names[orgId]}, ${name}` : name;
    }
    return names;
  });
  /** The organisation a manager is being added to. */
  protected readonly managerOrg = signal<Org | null>(null);
  protected readonly created = signal<CreatedAccount | null>(null);

  protected addManager(org: Org): void {
    this.created.set(null);
    this.managerOrg.set(org);
  }

  protected managerCreated(account: CreatedAccount): void {
    this.created.set(account);
    this.managerOrg.set(null);
  }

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
