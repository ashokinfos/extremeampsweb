'use client';

import type { IAddressInfo, ISaveAddress } from '@/modules/user/types/userTypes';

import { toast } from 'react-toastify';
import { fCurrency } from '@/shared/utils';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Iconify } from '@/shared/components/iconify';
import { DashboardContent } from '@/shared/layouts/home';
import { userService } from '@/modules/user/services/userService';
import { useCart } from '@/modules/product-catalog/contexts/CartContext';
import { emptyAddress, AddressFormDialog } from '@/modules/user/components/address-form-dialog';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Step from '@mui/material/Step';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Radio from '@mui/material/Radio';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Stepper from '@mui/material/Stepper';
import Checkbox from '@mui/material/Checkbox';
import StepLabel from '@mui/material/StepLabel';
import Typography from '@mui/material/Typography';
import RadioGroup from '@mui/material/RadioGroup';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';

import { checkoutService } from '../services/checkoutService';

import type {
  IInitiatePaymentResponse,
  IStockIssue,
  IShippingRate,
  IShippingAddress,
} from '../types/checkoutTypes';

// ----------------------------------------------------------------------

const STEPS = ['Shipping Address', 'Delivery Options', 'Payment'];
const PICKUP_PINCODE = '600001';
const TERMS_VERSION = 'v1.2';

const TERMS_AND_CONDITIONS = [
  'All purchases are final. No returns, refunds, or exchanges will be accepted after purchase.',
  'Products sold are intended for DIY (Do-It-Yourself) users and individuals with the required technical knowledge and skills.',
  'Customers are responsible for ensuring proper installation, handling, and usage of purchased items.',
  'The seller is not responsible for damages caused by incorrect installation, misuse, or modification of products.',
  'By placing an order, the customer confirms they understand the product specifications and usage requirements.',
  'Orders once confirmed cannot be cancelled after processing or shipment.',
  'Please review product details carefully before completing your purchase.',
  <>Orders are usually processed within <strong>3 to 5 business days</strong>.</>,
  'The courier partner may vary based on our previous delivery experience and service availability.',
];

const toShippingAddress = (a: IAddressInfo | ISaveAddress): IShippingAddress => ({
  FirstName: a.FirstName,
  LastName: a.LastName,
  PhoneNumber: a.PhoneNumber,
  AddressLine1: a.AddressLine1,
  AddressLine2: a.AddressLine2,
  Taluk: a.Taluk,
  City: a.City,
  State: a.State,
  PinCode: a.PinCode,
  AddressTitle: a.AddressTitle,
});

// ----------------------------------------------------------------------

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, fetchCart, updateItem, removeItem } = useCart();

  const [activeStep, setActiveStep] = useState(0);
  const [address, setAddress] = useState<IShippingAddress | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<IAddressInfo[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');

  // Add new address dialog
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  // Shipping
  const [shippingRates, setShippingRates] = useState<IShippingRate[]>([]);
  const [selectedCourier, setSelectedCourier] = useState<IShippingRate | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [ratesError, setRatesError] = useState('');

  // Payment
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [stockErrors, setStockErrors] = useState<IStockIssue[]>([]);
  const [stockActionItemId, setStockActionItemId] = useState<string | null>(null);

  // Terms & Conditions
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const data = await userService.getAddresses();
      setSavedAddresses(data);
      if (data.length > 0) {
        setSelectedAddressId(data[0].Id);
        setAddress(toShippingAddress(data[0]));
      }
    } catch {
      // user may have no addresses yet
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    fetchCart();
    loadAddresses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = cart?.Items ?? [];
  const subTotal = cart?.SubTotal ?? 0;
  const totalMetrixWeight = items.reduce((sum, i) => sum + i.MetrixWeight, 0) || 0.5;
  const totalProductWeight = items.reduce((sum, i) => sum + i.ProductWeight, 0) || 0.5;

  const handleSelectAddress = (id: string) => {
    setSelectedAddressId(id);
    const found = savedAddresses.find((a) => a.Id === id);
    if (found) setAddress(toShippingAddress(found));
  };

  const handleSaveNewAddress = async (form: ISaveAddress, saveToProfile: boolean) => {
    if (saveToProfile) {
      setSavingAddress(true);
      try {
        await userService.createAddress(form);
        toast.success('Address saved');
        await loadAddresses();
        // select the newly added address (last in list after reload)
        // will be auto-selected in loadAddresses if it's the first, otherwise select manually below
      } catch {
        toast.error('Failed to save address');
        setSavingAddress(false);
        return;
      }
      setSavingAddress(false);
    } else {
      // Use as one-time address without saving
      setAddress(toShippingAddress(form));
      setSelectedAddressId('__new__');
    }
    setAddDialogOpen(false);
  };

  const handleAddressNext = async () => {
    if (!address) {
      toast.error('Please select or add a shipping address');
      return;
    }
    setLoadingRates(true);
    setRatesError('');
    try {
      const rates = await checkoutService.getShippingRates({
        PickupPinCode: PICKUP_PINCODE,
        DeliveryPinCode: address.PinCode,
        Weight: totalMetrixWeight >= totalProductWeight ? totalMetrixWeight : totalProductWeight,
        COD: 0,
        State: address.State,
      });
      if (!rates || rates.length === 0) {
        setRatesError(
          'No shipping options available for this pincode. Please check and try again.'
        );
        return;
      }
      setShippingRates(rates);
      setSelectedCourier(rates[0]);
      setActiveStep(1);
    } catch (err: any) {
      setRatesError(
        err?.response?.data?.Message ||
        err?.message ||
        'Failed to fetch shipping rates. Please try again.'
      );
    } finally {
      setLoadingRates(false);
    }
  };

  const handleShippingNext = () => {
    if (!selectedCourier) {
      toast.error('Please select a delivery option');
      return;
    }
    setActiveStep(2);
  };

  const handleInitiatePayment = async () => {
    if (!selectedCourier || !address) return;
    setLoadingPayment(true);
    setStockErrors([]);
    try {
      const result = await checkoutService.initiateCheckout({
        ShippingAddress: address,
        SelectedCourierName: selectedCourier.CourierName,
        ShippingCost: selectedCourier.Rate,
        TermsAccepted: true,
        TermsVersion: TERMS_VERSION,
      });
      if (!result.Status) {
        const outOfStockItems =
          result.OutOfStockItems ??
          (result as IInitiatePaymentResponse & { outOfStockItems?: IStockIssue[] })
            .outOfStockItems;
        if (outOfStockItems?.length) {
          setStockErrors(outOfStockItems);
        } else {
          toast.error(result.Message || 'Failed to initiate payment');
        }
        return;
      }
      sessionStorage.setItem('pendingOrderId', result.MerchantOrderId);
      window.location.href = result.PaymentUrl;
    } catch (err: any) {
      // The API returns stock validation failures as HTTP 400, so Axios rejects
      // the request and puts the useful response payload on error.response.data.
      const responseData = err?.response?.data;
      const outOfStockItems =
        responseData?.OutOfStockItems ?? responseData?.outOfStockItems;

      if (Array.isArray(outOfStockItems) && outOfStockItems.length > 0) {
        setStockErrors(outOfStockItems);
      } else {
        toast.error(
          responseData?.Message ||
            responseData?.message ||
            'Payment initiation failed. Please try again.'
        );
      }
    } finally {
      setLoadingPayment(false);
    }
  };

  const handleReduceStockQuantity = async (itemId: string, variantId: string, quantity: number) => {
    setStockActionItemId(itemId);
    try {
      const isLoggedIn = !!localStorage.getItem('EcomAccessToken');
      await updateItem(itemId, quantity, isLoggedIn, variantId);
      setStockErrors((current) => current.filter((issue) => issue.VariantName !== items.find((item) => item.Id === itemId)?.VariantName));
      toast.success(`Quantity updated to ${quantity}`);
    } catch {
      toast.error('Could not update this item. Please try again.');
    } finally {
      setStockActionItemId(null);
    }
  };

  const handleRemoveStockItem = async (itemId: string, variantId: string) => {
    setStockActionItemId(itemId);
    try {
      const isLoggedIn = !!localStorage.getItem('EcomAccessToken');
      const variantName = items.find((item) => item.Id === itemId)?.VariantName;
      await removeItem(itemId, isLoggedIn, variantId);
      setStockErrors((current) => current.filter((issue) => issue.VariantName !== variantName));
      toast.success('Item removed from cart');
    } catch {
      toast.error('Could not remove this item. Please try again.');
    } finally {
      setStockActionItemId(null);
    }
  };

  // Opens T&C dialog — actual payment fires only after acceptance
  const handlePayClick = () => {
    setTermsChecked(false);
    setTermsDialogOpen(true);
  };

  const handleTermsAccept = () => {
    setTermsDialogOpen(false);
    handleInitiatePayment();
  };

  const orderTotal = subTotal + (selectedCourier?.Rate ?? 0);

  // ── Step 1: Address ───────────────────────────────────────────────────
  const renderAddressStep = () => (
    <Stack spacing={2.5}>
      {loadingAddresses ? (
        <Stack alignItems="center" py={3}>
          <CircularProgress size={28} />
        </Stack>
      ) : (
        <>
          {savedAddresses.length > 0 && (
            <RadioGroup
              value={selectedAddressId}
              onChange={(e) => handleSelectAddress(e.target.value)}
            >
              <Stack spacing={1.5}>
                {savedAddresses.map((a) => (
                  <Box
                    key={a.Id}
                    onClick={() => handleSelectAddress(a.Id)}
                    sx={{
                      p: 2,
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      border: (t) =>
                        `2px solid ${selectedAddressId === a.Id ? t.palette.primary.main : t.palette.divider}`,
                      bgcolor: selectedAddressId === a.Id ? 'primary.lighter' : 'background.paper',
                      transition: 'all 0.2s',
                    }}
                  >
                    <FormControlLabel
                      value={a.Id}
                      control={<Radio size="small" />}
                      label=""
                      sx={{ m: 0, position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                    />
                    <Stack direction="row" alignItems="flex-start" spacing={1.5}>
                      <Radio
                        size="small"
                        checked={selectedAddressId === a.Id}
                        onChange={() => handleSelectAddress(a.Id)}
                        sx={{ mt: -0.5, flexShrink: 0 }}
                      />
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" mb={0.25}>
                          <Typography variant="subtitle2">{a.AddressTitle || 'Address'}</Typography>
                        </Stack>
                        <Typography variant="body2" fontWeight={500}>
                          {a.FirstName} {a.LastName}
                          {a.PhoneNumber && (
                            <Typography component="span" variant="body2" color="text.secondary">
                              {' '}
                              · {a.PhoneNumber}
                            </Typography>
                          )}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {a.AddressLine1}
                          {a.AddressLine2 ? `, ${a.AddressLine2}` : ''}
                          {a.Taluk ? `, ${a.Taluk}` : ''}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {a.City}, {a.State} — {a.PinCode}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                ))}

                {/* One-time new address tile (shown after user fills form without saving) */}
                {selectedAddressId === '__new__' && address && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1.5,
                      border: (t) => `2px solid ${t.palette.primary.main}`,
                      bgcolor: 'primary.lighter',
                    }}
                  >
                    <Stack direction="row" alignItems="flex-start" spacing={1.5}>
                      <Radio size="small" checked sx={{ mt: -0.5, flexShrink: 0 }} />
                      <Box>
                        <Typography variant="subtitle2" mb={0.25}>
                          New Address
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                          {address.FirstName} {address.LastName}
                          {address.PhoneNumber && (
                            <Typography component="span" variant="body2" color="text.secondary">
                              {' '}
                              · {address.PhoneNumber}
                            </Typography>
                          )}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {address.AddressLine1}
                          {address.AddressLine2 ? `, ${address.AddressLine2}` : ''}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {address.City}, {address.State} — {address.PinCode}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                )}
              </Stack>
            </RadioGroup>
          )}

          {savedAddresses.length === 0 && !address && (
            <Alert severity="info">You have no saved addresses. Add one below to continue.</Alert>
          )}

          <Button
            variant="outlined"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setAddDialogOpen(true)}
            sx={{ alignSelf: 'flex-start' }}
          >
            Add New Address
          </Button>
        </>
      )}

      {ratesError && <Alert severity="error">{ratesError}</Alert>}

      <Button
        variant="contained"
        size="large"
        onClick={handleAddressNext}
        disabled={loadingRates || !address}
        endIcon={
          loadingRates ? (
            <CircularProgress size={16} color="inherit" />
          ) : (
            <Iconify icon="eva:arrow-ios-forward-fill" />
          )
        }
      >
        {loadingRates ? 'Fetching Shipping Rates...' : 'Continue to Delivery'}
      </Button>
    </Stack>
  );

  // ── Step 2: Shipping ──────────────────────────────────────────────────
  const renderShippingOptions = () => (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        Delivering to: {address?.AddressLine1}, {address?.City} - {address?.PinCode}
      </Typography>
      <Stack spacing={1.5}>
        {shippingRates.map((rate) => (
          <Box
            key={rate.CourierCompanyId}
            onClick={() => setSelectedCourier(rate)}
            sx={{
              p: 2,
              borderRadius: 1.5,
              cursor: 'pointer',
              transition: 'all 0.2s',
              border: (t) =>
                `2px solid ${selectedCourier?.CourierName === rate.CourierName ? t.palette.primary.main : t.palette.divider}`,
              bgcolor:
                selectedCourier?.CourierName === rate.CourierName
                  ? 'primary.lighter'
                  : 'background.paper',
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack spacing={0.25}>
                <Typography variant="subtitle2">{rate.CourierName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Est. {rate.EstimatedDays} day{rate.EstimatedDays !== 1 ? 's' : ''} delivery
                  {/* {rate.IsCODAvailable ? ' · COD available' : ''} */}
                </Typography>
                {rate.Description && (
                  <Typography variant="body2" color="text.secondary">
                    {rate.Description}
                  </Typography>
                )}
              </Stack>
              <Typography variant="subtitle1" color="primary.main" fontWeight={700}>
                {fCurrency(rate.Rate)}
              </Typography>
            </Stack>
          </Box>
        ))}
      </Stack>
      <Stack direction="row" spacing={1.5}>
        <Button
          variant="outlined"
          onClick={() => setActiveStep(0)}
          startIcon={<Iconify icon="eva:arrow-back-fill" />}
        >
          Back
        </Button>
        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={handleShippingNext}
          endIcon={<Iconify icon="eva:arrow-ios-forward-fill" />}
        >
          Continue to Payment
        </Button>
      </Stack>
    </Stack>
  );

  // ── Step 3: Payment ───────────────────────────────────────────────────
  const renderPaymentStep = () => (
    <Stack spacing={2.5}>
      {stockErrors.length > 0 && (
        <Alert severity="error" sx={{ alignItems: 'flex-start' }}>
          <Stack spacing={1.5} sx={{ width: '100%' }}>
            <Box>
              <Typography variant="subtitle2" fontWeight={700}>
                Some cart items need attention
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Stock changed before checkout. Update the quantities below and try again.
              </Typography>
            </Box>
            <Stack component="ul" spacing={1} sx={{ p: 0, m: 0, listStyle: 'none' }}>
              {stockErrors.map((issue, index) => {
                const matchingCartItem = items.find(
                  (item) =>
                    item.VariantName === issue.VariantName &&
                    item.Quantity === issue.Requested
                ) ?? items.find((item) => item.VariantName === issue.VariantName);
                const productName = issue.ProductName || matchingCartItem?.ProductName;
                const sku = issue.SKU || matchingCartItem?.SKU;

                return (
                  <Box
                    component="li"
                    key={`${issue.VariantName}-${issue.Requested}-${index}`}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'error.light',
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                    >
                      {matchingCartItem?.ImageUrl && (
                        <Box
                          component="img"
                          src={matchingCartItem.ImageUrl}
                          alt={productName || issue.VariantName}
                          sx={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 1 }}
                        />
                      )}
                      <Box flex={1} minWidth={0}>
                        <Typography variant="body2" fontWeight={700}>
                          {productName || issue.VariantName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {productName ? `${issue.VariantName} · ` : ''}
                          {sku ? `SKU ${sku}` : 'This item is in your cart'}
                        </Typography>
                        <Stack direction="row" spacing={0.75} alignItems="center" mt={0.75}>
                          <Typography variant="caption" color="text.secondary">
                            {issue.Available > 0
                              ? `Only ${issue.Available} available · ${issue.Requested} in cart`
                              : `${issue.Requested} in cart · currently unavailable`}
                          </Typography>
                        </Stack>
                      </Box>
                      <Chip
                        size="small"
                        color={issue.Available === 0 ? 'error' : 'warning'}
                        label={issue.Available === 0 ? 'Unavailable' : 'Low stock'}
                      />
                    </Stack>
                    {matchingCartItem && (
                      <Stack direction="row" spacing={1} justifyContent="flex-end" mt={1.25}>
                        {issue.Available > 0 && matchingCartItem.Quantity > issue.Available && (
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={stockActionItemId === matchingCartItem.Id}
                            onClick={() =>
                              handleReduceStockQuantity(
                                matchingCartItem.Id,
                                matchingCartItem.VariantId,
                                issue.Available
                              )
                            }
                          >
                            Reduce to {issue.Available}
                          </Button>
                        )}
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          disabled={stockActionItemId === matchingCartItem.Id}
                          onClick={() =>
                            handleRemoveStockItem(matchingCartItem.Id, matchingCartItem.VariantId)
                          }
                          startIcon={<Iconify icon="solar:trash-bin-trash-bold" width={16} />}
                        >
                          Remove item
                        </Button>
                        {stockActionItemId === matchingCartItem.Id && <CircularProgress size={18} />}
                      </Stack>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Stack>
        </Alert>
      )}
      <Alert severity="info">
        You will be redirected to PhonePe to complete your payment securely.
      </Alert>
      <Card variant="outlined" sx={{ p: 2 }}>
        <Typography variant="subtitle2" mb={1.5}>
          Order Summary
        </Typography>
        <Stack spacing={0.75}>
          {items.map((item) => (
            <Stack key={item.Id} direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 220 }}>
                {item.ProductName} [{item.VariantName}] × {item.Quantity}
              </Typography>
              <Typography variant="body2">{fCurrency(item.ItemTotal)}</Typography>
            </Stack>
          ))}
          <Divider sx={{ my: 0.5 }} />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2">Subtotal</Typography>
            <Typography variant="body2">{fCurrency(subTotal)}</Typography>
          </Stack>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2">Shipping ({selectedCourier?.CourierName})</Typography>
            <Typography variant="body2">{fCurrency(selectedCourier?.Rate ?? 0)}</Typography>
          </Stack>
          <Divider sx={{ my: 0.5 }} />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="subtitle1" fontWeight={700}>
              Total
            </Typography>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main">
              {fCurrency(orderTotal)}
            </Typography>
          </Stack>
        </Stack>
      </Card>
      {address && (
        <Card variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" mb={1}>
            Delivering to
          </Typography>
          <Typography variant="body2" fontWeight={500}>
            {address.FirstName} {address.LastName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {address.PhoneNumber}
          </Typography>
          <Typography variant="body2">
            {address.AddressLine1}
            {address.AddressLine2 ? `, ${address.AddressLine2}` : ''}
          </Typography>
          <Typography variant="body2">
            {address.City}, {address.State} - {address.PinCode}
          </Typography>
        </Card>
      )}
      <Stack direction="row" spacing={1.5}>
        <Button
          variant="outlined"
          onClick={() => setActiveStep(1)}
          startIcon={<Iconify icon="eva:arrow-back-fill" />}
        >
          Back
        </Button>
        <Button
          variant="contained"
          size="large"
          fullWidth
          color="primary"
          onClick={handlePayClick}
          disabled={loadingPayment}
          startIcon={
            loadingPayment ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <Iconify icon="solar:lock-password-bold" />
            )
          }
        >
          {loadingPayment ? 'Redirecting...' : `Pay ${fCurrency(orderTotal)}`}
        </Button>
      </Stack>
    </Stack>
  );

  // ── Empty cart guard ──────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <Box sx={{ maxWidth: 480, mx: 'auto', mt: 10, textAlign: 'center', px: 2 }}>
        <Iconify icon="solar:cart-3-bold" width={72} sx={{ color: 'text.disabled', mb: 2 }} />
        <Typography variant="h5" mb={1}>
          Your cart is empty
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Add some products before checking out.
        </Typography>
        <Button variant="contained" onClick={() => router.push('/')}>
          Continue Shopping
        </Button>
      </Box>
    );
  }

  return (
    <DashboardContent>
      <Typography variant="h4" mb={4}>
        Checkout
      </Typography>

      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {STEPS.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" mb={2.5}>
              {STEPS[activeStep]}
            </Typography>
            {activeStep === 0 && renderAddressStep()}
            {activeStep === 1 && renderShippingOptions()}
            {activeStep === 2 && renderPaymentStep()}
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6" mb={2}>
              Cart ({items.length} item{items.length !== 1 ? 's' : ''})
            </Typography>
            <Stack spacing={1.5}>
              {items.map((item) => (
                <Stack key={item.Id} direction="row" spacing={1.5} alignItems="center">
                  <Box
                    component="img"
                    src={item.ImageUrl ? item.ImageUrl : '/assets/placeholder.png'}
                    alt={item.ProductName}
                    sx={{
                      width: 52,
                      height: 52,
                      objectFit: 'fill',
                      borderRadius: 1,
                      flexShrink: 0,
                    }}
                  />
                  <Box flex={1} minWidth={0}>
                    <Typography variant="body2" noWrap fontWeight={500}>
                      {item.ProductName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.VariantName} × {item.Quantity}
                    </Typography>
                    <Typography variant="body2" color="primary.main" fontWeight={600}>
                      {item.MetrixWeight} kg
                    </Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {fCurrency(item.ItemTotal)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Subtotal
                </Typography>
                <Typography variant="body2">{fCurrency(subTotal)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Shipping
                </Typography>
                <Typography variant="body2">
                  {selectedCourier ? fCurrency(selectedCourier.Rate) : '—'}
                </Typography>
              </Stack>
              <Divider />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1" fontWeight={700}>
                  Total
                </Typography>
                <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                  {fCurrency(orderTotal)}
                </Typography>
              </Stack>
            </Stack>
          </Card>
        </Grid>
      </Grid>

      <AddressFormDialogWithSaveOption
        open={addDialogOpen}
        saving={savingAddress}
        onClose={() => setAddDialogOpen(false)}
        onSave={handleSaveNewAddress}
      />

      {/* ── Purchase Terms & Conditions Dialog ─────────────────────────── */}
      <Dialog
        open={termsDialogOpen}
        onClose={() => setTermsDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">Purchase Terms and Conditions</Typography>
            <Typography variant="caption" color="text.secondary">
              Version: {TERMS_VERSION}
            </Typography>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={1.5}>
            {TERMS_AND_CONDITIONS.map((term, index) => (
              <Stack key={index} direction="row" spacing={1.5} justifyContent="flex-start" alignItems="center">
                <Box
                  sx={{
                    mt: 0.4,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: 'primary.main',
                    flexShrink: 0,
                  }}
                />
                <Typography variant="body2">{term}</Typography>
              </Stack>
            ))}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, flexDirection: 'column', alignItems: 'stretch', gap: 1.5 }}>
          <FormControlLabel
            control={
              <Checkbox
                checked={termsChecked}
                onChange={(e) => setTermsChecked(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography variant="body2">
                I have read and agree to the Purchase Terms and Conditions
              </Typography>
            }
            sx={{ ml: 0 }}
          />
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => setTermsDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              fullWidth
              disabled={!termsChecked}
              onClick={handleTermsAccept}
              startIcon={<Iconify icon="solar:lock-password-bold" />}
            >
              Accept & Pay {fCurrency(orderTotal)}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
}

// ── Wrapper that adds "Save to my addresses" checkbox ─────────────────

interface AddressDialogProps {
  open: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (form: ISaveAddress, saveToProfile: boolean) => void;
}

function AddressFormDialogWithSaveOption({ open, saving, onClose, onSave }: AddressDialogProps) {
  const [saveToProfile, setSaveToProfile] = useState(true);

  useEffect(() => {
    if (open) setSaveToProfile(true);
  }, [open]);

  const handleSave = (form: ISaveAddress) => {
    onSave(form, saveToProfile);
  };

  return (
    <AddressFormDialog
      open={open}
      title="Add New Address"
      initialValues={emptyAddress}
      saving={saving}
      onClose={onClose}
      onSave={handleSave}
      extraContent={
        <FormControlLabel
          control={
            <input
              type="checkbox"
              checked={saveToProfile}
              onChange={(e) => setSaveToProfile(e.target.checked)}
              style={{ marginRight: 8 }}
            />
          }
          label={
            <Typography variant="body2" color="text.secondary">
              Save this address to my profile
            </Typography>
          }
          sx={{ mt: 1, ml: 0 }}
        />
      }
    />
  );
}
