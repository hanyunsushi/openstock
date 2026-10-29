'use client';

import {
    Controller,
    type Control,
    type FieldValues,
    type Path,
} from 'react-hook-form';
import { useLocale } from '@/components/LocaleProvider';

type ChoiceChipsProps<T extends FieldValues> = {
    name: Path<T>;
    label: string;
    options: readonly { value: string; label: string }[];
    control: Control<T>;
};
// 单选框：原生互斥、方向键和表单焦点，16px 圆点不改变数据值。
export default function ChoiceChips<T extends FieldValues>({
    name,
    label,
    options,
    control,
}: ChoiceChipsProps<T>) {
    const { t } = useLocale();
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <fieldset className="flex min-w-0 flex-col gap-2">
                    <legend className="form-label mb-2">{t(label)}</legend>
                    <div className="flex flex-wrap gap-x-2 gap-y-1">
                        {options.map((option, index) => (
                            <label key={option.value} className="choice-option">
                                <input
                                    data-testid={`choice-${String(name)}-${option.value}`}
                                    ref={index === 0 ? field.ref : undefined}
                                    type="radio"
                                    name={field.name}
                                    value={option.value}
                                    checked={field.value === option.value}
                                    onChange={() =>
                                        field.onChange(option.value)
                                    }
                                    onBlur={field.onBlur}
                                />
                                <span>{t(option.label)}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}
        />
    );
}
