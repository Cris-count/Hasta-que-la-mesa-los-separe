import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService, ZONE_LABEL } from '../../core/services/wedding-data.service';

@Component({
  selector: 'hq-rules-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rules-page.html',
  styles: [
    `
      :host {
        display: block;
      }
      article {
        max-width: 70rem;
        margin: auto;
        padding: clamp(1rem, 4vw, 4rem);
      }
      h1,
      h2 {
        color: var(--c-borgona);
      }
      header p {
        max-width: 56ch;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
        gap: 1rem;
        margin: 2rem 0;
      }
      section {
        background: var(--c-superficie);
        border: 1px solid var(--c-linea);
        border-top: 3px solid var(--c-dorado);
        padding: 1.25rem;
      }
      ul {
        padding-inline-start: 1.2rem;
      }
      summary {
        cursor: pointer;
        color: var(--c-borgona);
      }
      .mesas {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0;
        list-style: none;
      }
      .mesas li {
        padding: 0.35rem 0.6rem;
        border-radius: 1rem;
        background: var(--c-dorado-velo);
      }
    `,
  ],
})
export class RulesPage {
  protected readonly data = inject(WeddingDataService);
  protected readonly zones = ZONE_LABEL;
  protected readonly severities = ['normal', 'grave'] as const;
  protected neighbors(ids: readonly number[]): string {
    return ids.map((id) => this.data.tableNumber(id)).join(', ') || 'ninguna';
  }
}
