
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const studentSchema = z.object({
  matricule: z.string().trim().min(2, 'Enter a matriculation number'),
  firstName: z.string().trim().min(2, 'First name must have at least 2 characters'),
  lastName: z.string().trim().min(2, 'Last name must have at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(9, 'Enter a valid phone number'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['male', 'female']),
  department: z.string().min(1, 'Select a department'),
  programme: z.string().min(1, 'Select a programme'),
  level: z.enum(['Level 100', 'Level 200', 'Level 300', 'Level 400']),
  admissionYear: z.coerce.number().int().min(2000).max(2100),
});

type StudentFormData = z.output<typeof studentSchema>;

interface StudentRegistrationFormProps {
  onCancel: () => void;
  onSubmit: (data: StudentFormData) => Promise<void>;
}

export default function StudentRegistrationForm({
  onCancel,
  onSubmit,
}: StudentRegistrationFormProps) {
  const {
  register,
  handleSubmit,
  formState: { errors, isSubmitting },
} = useForm<
  z.input<typeof studentSchema>,
  unknown,
  z.output<typeof studentSchema>
>({
  resolver: zodResolver(studentSchema),
    defaultValues: {
      matricule: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      department: '',
      programme: '',
      admissionYear: new Date().getFullYear(),
    },
  });

  return (
    <form className="registration-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="form-section">
        <h3>Personal Information</h3>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="matricule">Matriculation Number</label>
            <input id="matricule" {...register('matricule')} />
            {errors.matricule && <small>{errors.matricule.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="firstName">First Name</label>
            <input id="firstName" {...register('firstName')} />
            {errors.firstName && <small>{errors.firstName.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="lastName">Last Name</label>
            <input id="lastName" {...register('lastName')} />
            {errors.lastName && <small>{errors.lastName.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="dateOfBirth">Date of Birth</label>
            <input id="dateOfBirth" type="date" {...register('dateOfBirth')} />
            {errors.dateOfBirth && <small>{errors.dateOfBirth.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="gender">Gender</label>
            <select id="gender" {...register('gender')}>
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            {errors.gender && <small>{errors.gender.message}</small>}
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Contact Information</h3>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="email">Email Address</label>
            <input id="email" type="email" {...register('email')} />
            {errors.email && <small>{errors.email.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="phone">Phone Number</label>
            <input id="phone" type="tel" {...register('phone')} />
            {errors.phone && <small>{errors.phone.message}</small>}
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Academic Information</h3>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="department">Department</label>
            <select id="department" {...register('department')}>
              <option value="">Select department</option>
              <option value="Software Engineering">Software Engineering</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Business Administration">Business Administration</option>
            </select>
            {errors.department && <small>{errors.department.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="programme">Programme</label>
            <input
              id="programme"
              placeholder="e.g. BSc Software Engineering"
              {...register('programme')}
            />
            {errors.programme && <small>{errors.programme.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="level">Level</label>
            <select id="level" {...register('level')}>
              <option value="">Select level</option>
              <option value="Level 100">Level 100</option>
              <option value="Level 200">Level 200</option>
              <option value="Level 300">Level 300</option>
              <option value="Level 400">Level 400</option>
            </select>
            {errors.level && <small>{errors.level.message}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="admissionYear">Admission Year</label>
            <input
              id="admissionYear"
              type="number"
              {...register('admissionYear')}
            />
            {errors.admissionYear && (
              <small>{errors.admissionYear.message}</small>
            )}
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="cancel-button" onClick={onCancel}>
          Cancel
        </button>

        <button type="submit" className="primary-button" disabled={isSubmitting}>
          Register Student
        </button>
      </div>
    </form>
  );
}
