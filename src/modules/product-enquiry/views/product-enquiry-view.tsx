'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { DashboardContent } from '@/shared/layouts/home';
import { productEnquiryService } from '../services/productEnquiryService';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from '@/shared/components/iconify';

const MAX_IMAGES = 3;
const MAX_IMAGE_SIZE = 3 * 1024 * 1024;

export default function ProductEnquiryView() {
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [productName, setProductName] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const previews = useMemo(() => images.map((file) => ({ file, url: URL.createObjectURL(file) })), [images]);
  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await productEnquiryService.create({
        CustomerName: customerName.trim(),
        PhoneNumber: phoneNumber.trim(),
        Email: email.trim(),
        ProductName: productName.trim(),
        ProductDescription: productDescription.trim(),
        Images: images,
      });
      toast.success(result.Message || 'Your product enquiry has been submitted.');
      setCustomerName('');
      setPhoneNumber('');
      setEmail('');
      setProductName('');
      setProductDescription('');
      setImages([]);
    } catch {
      // The API interceptor displays the returned error message.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardContent maxWidth="md">
      <Paper elevation={2} sx={{ p: { xs: 2.5, sm: 4 }, mt: 4, mb: 5 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Request an Unavailable Product
        </Typography>
        <Typography color="text.secondary" align="center" sx={{ mb: 3 }}>
          Tell us what you are looking for and our team will get back to you.
        </Typography>

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            <TextField
              required fullWidth label="Customer Name" value={customerName}
              onChange={(event) => setCustomerName(event.target.value)} inputProps={{ maxLength: 150 }}
            />
            <TextField
              required fullWidth label="Phone Number" type="tel" value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)} inputProps={{ maxLength: 30, pattern: '[0-9+()\\s-]{7,30}' }}
              helperText="Enter a valid phone number."
            />
            <TextField
              fullWidth label="Email ID (optional)" type="email" value={email}
              onChange={(event) => setEmail(event.target.value)} inputProps={{ maxLength: 254 }}
            />
            <TextField
              required fullWidth label="Product Name" value={productName}
              onChange={(event) => setProductName(event.target.value)} inputProps={{ maxLength: 200 }}
            />
            <TextField
              required fullWidth multiline minRows={4} label="Product Description" value={productDescription}
              onChange={(event) => setProductDescription(event.target.value)} inputProps={{ maxLength: 5000 }}
            />

            <Box>
              <Button component="label" variant="outlined" startIcon={<Iconify icon="solar:cloud-upload-bold" />}>
                Add product images ({images.length}/{MAX_IMAGES})
                <input hidden type="file" accept="image/*" multiple onChange={handleImageSelect} />
              </Button>
              <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.75 }}>
                Optional. Up to 3 images, 3 MB each.
              </Typography>
              {!!previews.length && (
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
                  {previews.map(({ file, url }, index) => (
                    <Box key={`${file.name}-${file.lastModified}-${index}`} sx={{ position: 'relative' }}>
                      <Box component="img" src={url} alt={file.name} sx={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 1 }} />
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

            <Button type="submit" variant="contained" size="large" disabled={submitting}>
              {submitting ? <CircularProgress size={24} color="inherit" /> : 'Submit Enquiry'}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </DashboardContent>
  );
}
