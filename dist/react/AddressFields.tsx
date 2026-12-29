'use client';

import type { ReactNode } from 'react';
import { COUNTRIES, findCountry, townsOf } from '../format/places';
import InputField, { Field, SelectField } from './Field';
import Select from './Select';

export interface AddressValue {
  line1: string;
  line2: string;
  town: string;
  postalCode: string;
  /** The code (`TT`) or name, whichever the app stores. Empty is the first country Kairos works in. */
  country: string;
}

export interface AddressFieldsProps {
  value: AddressValue;
  /** The parts that changed. */
  onChange: (change: Partial<AddressValue>) => void;
  /** What to say under a part that was refused. */
  errors?: Partial<Record<keyof AddressValue, ReactNode>>;
  hints?: Partial<Record<keyof AddressValue, ReactNode>>;
  /** The parts that must be filled in. */
  required?: Array<keyof AddressValue>;
  disabled?: boolean;
  /**
   * Whether the browser may offer the person's own address. True for their own
   * or their business's; leave it out for a customer's or a supplier's.
   */
  autoFill?: boolean;
}

/**
 * An address, the same in every Kairos app: two lines, the town, the postal
 * code and the country. **Every address a person types goes through this**;
 * never one text box, and never a town typed from memory.
 *
 * The town is chosen from the country's towns (`format/places`), and a place
 * the list leaves out can be typed. With one country to choose, the country is
 * shown and cannot be changed. A record already holding another country keeps
 * it, and its town is typed.
 */
export default function AddressFields({ value, onChange, errors = {}, hints = {}, required = [], disabled, autoFill }: AddressFieldsProps) {
  const country = value.country.trim() || COUNTRIES[0].code;
  const known = findCountry(country);
  const towns = townsOf(country);
  const fill = (name: string) => (autoFill ? name : 'off');
  const needs = (part: keyof AddressValue) => required.includes(part);

  return (
    <div className="kairos-address-fields">
      <InputField
        label="Address line 1" name="address-line1" autoComplete={fill('address-line1')} value={value.line1} disabled={disabled}
        required={needs('line1')} hint={hints.line1} error={errors.line1} onChange={(event) => onChange({ line1: event.target.value })}
      />
      <InputField
        label="Address line 2" name="address-line2" autoComplete={fill('address-line2')} value={value.line2} disabled={disabled}
        required={needs('line2')} hint={hints.line2} error={errors.line2} onChange={(event) => onChange({ line2: event.target.value })}
      />
      {towns.length ? (
        <Field label="Town or city" required={needs('town')} hint={hints.town} error={errors.town}>
          {({ id, describedBy }) => (
            <Select
              id={id} describedBy={describedBy} invalid={Boolean(errors.town)} required={needs('town')} disabled={disabled}
              label="Town or city" placeholder="Choose a town" filterPlaceholder="Type a town" allowTyped noneLabel={needs('town') ? undefined : 'No town'}
              value={value.town} onValueChange={(town) => onChange({ town })}
              options={towns.map((town) => ({ value: town, label: town }))}
            />
          )}
        </Field>
      ) : (
        <InputField
          label="Town or city" name="address-town" autoComplete={fill('address-level2')} value={value.town} disabled={disabled}
          required={needs('town')} hint={hints.town} error={errors.town} onChange={(event) => onChange({ town: event.target.value })}
        />
      )}
      <InputField
        label="Postal code" name="address-postal" autoComplete={fill('postal-code')} value={value.postalCode} disabled={disabled}
        required={needs('postalCode')} hint={hints.postalCode} error={errors.postalCode} onChange={(event) => onChange({ postalCode: event.target.value })}
      />
      <SelectField
        label="Country" name="address-country" value={known?.code ?? country} hint={hints.country} error={errors.country}
        disabled={disabled || (COUNTRIES.length === 1 && known !== undefined)}
        onChange={(event) => onChange({ country: event.target.value, town: '' })}
      >
        {known ? null : <option value={country}>{country}</option>}
        {COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </SelectField>
    </div>
  );
}
