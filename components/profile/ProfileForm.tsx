'use client';

import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import LoadingIndicator from '@/components/LoadingIndicator';
import InputField from "@/components/forms/InputField";
import ChoiceChips from "@/components/forms/ChoiceChips";
import { CountrySelectField } from "@/components/forms/CountrySelectField";
import { INVESTMENT_GOALS, PREFERRED_INDUSTRIES, RISK_TOLERANCE_OPTIONS } from "@/lib/constants";
import { updateProfile, type ProfileInput } from "@/lib/actions/profile.actions";
import { useLocale } from '@/components/LocaleProvider';

export default function ProfileForm({ initial }: { initial: ProfileInput }) {
    const router = useRouter();
    const { t } = useLocale();
    const { register, control, handleSubmit, formState: { errors, isSubmitting, isDirty }, reset } = useForm<ProfileInput>({
        defaultValues: initial,
        mode: 'onBlur',
    });

    const onSubmit = async (values: ProfileInput) => {
        const result = await updateProfile(values);
        if (!result.success) {
            toast.error(t('Couldn’t save'), { description: t(result.error ?? 'Couldn’t save your profile.') });
            return;
        }
        toast.success(t('Profile saved'));
        reset(values);
        router.refresh();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 form-body">
            <InputField
                name="name"
                label={t('Name')}
                placeholder={t('Your name')}
                register={register}
                error={errors.name}
                validation={{ required: t('Name is required'), minLength: { value: 2, message: t('At least 2 characters') } }}
            />
            <CountrySelectField name="country" label={t('Country')} control={control} error={errors.country} required />
            <ChoiceChips name="investmentGoals" label={t('Investment goal')} options={INVESTMENT_GOALS} control={control} />
            <ChoiceChips name="riskTolerance" label={t('Risk tolerance')} options={RISK_TOLERANCE_OPTIONS} control={control} />
            <ChoiceChips name="preferredIndustry" label={t('Preferred industry')} options={PREFERRED_INDUSTRIES} control={control} />
            <div className="flex items-center gap-3 pt-1">
                <button data-testid="profile-save" type="submit" disabled={isSubmitting || !isDirty} aria-busy={isSubmitting} className="btn btn-primary">
                    {isSubmitting && <LoadingIndicator small />}{isSubmitting ? t('Saving') : t('Save changes')}
                </button>
                {!isDirty && <span className="text-[13px] text-faint">{t('Up to date')}</span>}
            </div>
        </form>
    );
}
