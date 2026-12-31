'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { DashboardContent } from '@/shared/layouts/home';
import { productEnquiryService } from '../services/productEnquiryService';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from '@/shared/components/iconify';

const MAX_IMAGES = 3;
const MAX_IMAGE_SIZE = 3 * 1024 * 1024;

const initialValues = {
  customerName: '',
  phoneNumber: '',
  email: '',
  productName: '',
  productDescription: '',
};

const validationSchema = Yup.object({
  customerName: Yup.string().trim().max(150, 'Name must be 150 characters or fewer').required('Customer name is required'),
  phoneNumber: Yup.string()
    .trim()
    .required('Phone number is required')
    .matches(/^[0-9+()\s-]{7,30}$/, 'Enter a valid phone number'),
  email: Yup.string()
    .trim()
    .max(254, 'Email must be 254 characters or fewer')
    .email('Enter a valid email address'),
  productName: Yup.string().trim().max(200, 'Product name must be 200 characters or fewer').required('Product name is required'),
  productDescription: Yup.string()
    .trim()
    .max(5000, 'Product description must be 5000 characters or fewer')
    .required('Product description is required'),
});

export default function ProductEnquiryView() {
  const [images, setImages] = useState<File[]>([]);

  const previews = useMemo(() => images.map((file) => ({ file, url: URL.createObjectURL(file) })), [images]);
  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

  const formik = useFormik({
    initialValues,
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
      try {
        const result = await productEnquiryService.create({
          CustomerName: values.customerName.trim(),
          PhoneNumber: values.phoneNumber.trim(),
          Email: values.email.trim(),
          ProductName: values.productName.trim(),
          ProductDescription: values.productDescription.trim(),
          Images: images,
        });
        toast.success(result.Message || 'Your product enquiry has been submitted.');
        resetForm();
        setImages([]);
      } catch {
        // The API interceptor displays the returned error message.
      }
    },
  });

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (images.length + selected.length > MAX_IMAGES) {
      toast.error('You can attach up to 3 images.');
      return;
    }
    if (selected.some((file) => !file.type.startsWith('image/'))) {
      toast.error('Please select image files only.');
      return;
    }
    if (selected.some((file) => file.size > MAX_IMAGE_SIZE)) {
      toast.error('Each image must be 3 MB or smaller.');
      return;
    }
    setImages((current) => [...current, ...selected]);
  };

  return (
    <DashboardContent maxWidth="md">
      <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 }, mt: { xs: 2, sm: 3 }, mb: 4 }}>
        <Typography variant="h5" align="center" gutterBottom>
          Request an Unavailable Product
        </Typography>
        <Typography color="text.secondary" align="center" sx={{ mb: 2.5, mx: 'auto', maxWidth: 620 }}>
          Looking for an amplifier board or audio product that is unavailable in our store? Share the details below and the Extreme Amps team will get back to you.
        </Typography>

        <Box component="form" onSubmit={formik.handleSubmit} noValidate>
          <Stack spacing={2}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  required fullWidth size="small" label="Your name" name="customerName"
                  value={formik.values.customerName} onChange={formik.handleChange} onBlur={formik.handleBlur}
                  inputProps={{ maxLength: 150 }}
                  error={formik.touched.customerName && Boolean(formik.errors.customerName)}
                  helperText={formik.touched.customerName && formik.errors.customerName}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  required fullWidth size="small" label="Phone number" type="tel" name="phoneNumber"
                  value={formik.values.phoneNumber} onChange={formik.handleChange} onBlur={formik.handleBlur}
                  inputProps={{ maxLength: 30 }}
                  error={formik.touched.phoneNumber && Boolean(formik.errors.phoneNumber)}
                  helperText={formik.touched.phoneNumber ? formik.errors.phoneNumber : 'We will use this to contact you.'}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth size="small" label="Email (optional)" type="email" name="email"
                  value={formik.values.email} onChange={formik.handleChange} onBlur={formik.handleBlur}
                  inputProps={{ maxLength: 254 }}
                  error={formik.touched.email && Boolean(formik.errors.email)}
                  helperText={formik.touched.email && formik.errors.email}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  required fullWidth size="small" label="Product name" name="productName"
                  value={formik.values.productName} onChange={formik.handleChange} onBlur={formik.handleBlur}
                  inputProps={{ maxLength: 200 }}
                  error={formik.touched.productName && Boolean(formik.errors.productName)}
                  helperText={formik.touched.productName && formik.errors.productName}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  required fullWidth size="small" multiline minRows={3} label="Product details" name="productDescription"
                  placeholder="Include model, specifications, or a link if you have one."
                  value={formik.values.productDescription} onChange={formik.handleChange} onBlur={formik.handleBlur}
                  inputProps={{ maxLength: 5000 }}
                  error={formik.touched.productDescription && Boolean(formik.errors.productDescription)}
                  helperText={formik.touched.productDescription ? formik.errors.productDescription : 'Describe the product you are looking for.'}
                />
              </Grid>
            </Grid>

            <Box sx={{ p: 1.5, border: (theme) => `1px dashed ${theme.palette.divider}`, borderRadius: 1.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                <Button
                  component="label"
                  variant="outlined"
                  size="small"
                  disabled={images.length >= MAX_IMAGES}
                  startIcon={<Iconify icon="solar:cloud-upload-bold" />}
                >
                  Add photos ({images.length}/{MAX_IMAGES})
                  <input hidden type="file" accept="image/*" multiple onChange={handleImageSelect} />
                </Button>
                <Typography variant="caption" color="text.secondary">
                  Optional · up to 3 images, 3 MB each
                </Typography>
              </Stack>
              {!!previews.length && (
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
                  {previews.map(({ file, url }, index) => (
                    <Box key={`${file.name}-${file.lastModified}-${index}`} sx={{ position: 'relative' }}>
                      <Box component="img" src={url} alt={file.name} sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 1 }} />
                      <IconButton
                        aria-label={`Remove ${file.name}`} size="small" onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
                        sx={{ position: 'absolute', top: 2, right: 2, bgcolor: 'background.paper' }}
                      >
                        <Iconify icon="solar:close-circle-bold" />
                      </IconButton>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Button
              type="submit"
              variant="contained"
              size="medium"
              disabled={formik.isSubmitting}
              sx={{ alignSelf: { xs: 'center', sm: 'flex-end' }, minWidth: 170 }}
            >
              {formik.isSubmitting ? (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={18} color="inherit" />
                  <span>Submitting…</span>
                </Stack>
              ) : 'Submit request'}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </DashboardContent>
  );
}
