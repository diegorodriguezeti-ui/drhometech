import imageCompression from 'browser-image-compression'
import {
  AlertTriangle,
  Check,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Package,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STORE_INFO, formatUSD } from '../lib/storeInfo'
import { filtrarProductosPorBusqueda } from '../lib/search'
import {
  PRODUCTS_BUCKET,
  fetchAllProducts,
  isSupabaseConfigured,
  requireSupabase,
  supabase,
} from '../lib/supabase'

const MAX_PRODUCT_IMAGES = 5
const ADMIN_PAGE_SIZE = 40
const DEFAULT_CATEGORY = 'Producto'
const OWNER_EMAIL = 'admin@drhometech.com'

function extractStoragePathFromPublicUrl(url) {
  if (!url) return null
  const marker = `/storage/v1/object/public/${PRODUCTS_BUCKET}/`
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(url.slice(idx + marker.length).split('?')[0])
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured && Boolean(supabase))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  // Product list state
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [listError, setListError] = useState('')
  const [adminSearch, setAdminSearch] = useState('')
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [visibleCount, setVisibleCount] = useState(ADMIN_PAGE_SIZE)

  // Inline edits, stock & featured toggle
  const [priceDrafts, setPriceDrafts] = useState({})
  const [savingPriceId, setSavingPriceId] = useState(null)
  const [savedPriceId, setSavedPriceId] = useState(null)
  const [togglingStockId, setTogglingStockId] = useState(null)
  const [togglingFeaturedId, setTogglingFeaturedId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Upload / Edit form state (multi-image)
  const [editingProduct, setEditingProduct] = useState(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState(DEFAULT_CATEGORY)
  const [description, setDescription] = useState('')
  const [formImages, setFormImages] = useState([])
  const [compressionNote, setCompressionNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formFeedback, setFormFeedback] = useState({ type: '', message: '' })

  // Owner password change modal state
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [updatingPassword, setUpdatingPassword] = useState(false)

  const formSectionRef = useRef(null)
  const formImagesRef = useRef([])
  useEffect(() => {
    formImagesRef.current = formImages
  }, [formImages])

  // Watch auth session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return
    }

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data?.session || null)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Clean up object preview URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of formImagesRef.current) {
        if (item.kind === 'new') {
          URL.revokeObjectURL(item.previewUrl)
        }
      }
    }
  }, [])

  // Lock background scroll when password modal is open
  useEffect(() => {
    if (!isPasswordModalOpen) return
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !updatingPassword) {
        setIsPasswordModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPasswordModalOpen, updatingPassword])

  const applyProductsRows = useCallback((rows) => {
    setProducts(rows)
    const drafts = {}
    for (const p of rows) {
      drafts[p.id] = String(p.price ?? '')
    }
    setPriceDrafts(drafts)
  }, [])

  const fetchProducts = useCallback(async () => {
    if (!supabase) return
    setLoadingProducts(true)
    setListError('')

    const { data, error } = await fetchAllProducts('*')

    if (error) {
      setListError(error.message || 'No se pudieron cargar los productos.')
    } else {
      applyProductsRows(data || [])
    }
    setLoadingProducts(false)
  }, [applyProductsRows])

  useEffect(() => {
    if (!session || !supabase) return
    let active = true

    fetchAllProducts('*').then(({ data, error }) => {
      if (!active) return
      if (error) {
        setListError(error.message || 'No se pudieron cargar los productos.')
      } else {
        setListError('')
        applyProductsRows(data || [])
      }
      setLoadingProducts(false)
    })

    return () => {
      active = false
    }
  }, [session, applyProductsRows])

  const existingCategories = useMemo(() => {
    const set = new Set()
    for (const p of products) {
      if (p.category?.trim()) set.add(p.category.trim())
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
  }, [products])

  const filteredProducts = useMemo(() => {
    const base = onlyFeatured ? products.filter((p) => p.is_featured === true) : products
    return filtrarProductosPorBusqueda(base, adminSearch)
  }, [products, adminSearch, onlyFeatured])

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  )

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setSigningIn(true)
    try {
      const client = requireSupabase()
      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
    } catch (err) {
      setAuthError(err.message || 'Credenciales inválidas.')
    } finally {
      setSigningIn(false)
    }
  }

  async function handleLogout() {
    if (!supabase) return
    await supabase.auth.signOut()
    setProducts([])
  }

  function openPasswordModal() {
    setNewPassword('')
    setConfirmPassword('')
    setPasswordError('')
    setPasswordSuccess('')
    setIsPasswordModalOpen(true)
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (newPassword.length < 6) {
      setPasswordError('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Las contraseñas no coinciden.')
      return
    }

    setUpdatingPassword(true)
    try {
      const client = requireSupabase()
      const { error } = await client.auth.updateUser({ password: newPassword })
      if (error) throw error

      setPasswordSuccess('Contraseña actualizada correctamente.')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => {
        setIsPasswordModalOpen(false)
        setPasswordSuccess('')
      }, 1400)
    } catch (err) {
      setPasswordError(err.message || 'No se pudo actualizar la contraseña.')
    } finally {
      setUpdatingPassword(false)
    }
  }

  function revokeNewPreviews(imagesList) {
    for (const item of imagesList) {
      if (item.kind === 'new') {
        URL.revokeObjectURL(item.previewUrl)
      }
    }
  }

  function updateImageNote(nextList, extraSuffix = '') {
    if (nextList.length === 0) {
      setCompressionNote('')
      return
    }
    const newFiles = nextList.filter((entry) => entry.kind === 'new')
    if (newFiles.length === 0) {
      setCompressionNote(
        `${nextList.length} ${
          nextList.length === 1 ? 'foto actual' : 'fotos actuales'
        }${extraSuffix}. Puedes quitar fotos o agregar nuevas (máx. ${MAX_PRODUCT_IMAGES}).`
      )
      return
    }
    const newKb = newFiles.reduce((sum, entry) => sum + entry.file.size / 1024, 0)
    setCompressionNote(
      `${nextList.length} ${
        nextList.length === 1 ? 'foto' : 'fotos'
      } (${newFiles.length} nueva${newFiles.length === 1 ? '' : 's'}, ${newKb.toFixed(0)} KB original)${extraSuffix} — compresión automática a WebP (máx. 800px).`
    )
  }

  function resetFormFields() {
    revokeNewPreviews(formImagesRef.current)
    setEditingProduct(null)
    setName('')
    setPrice('')
    setCategory(DEFAULT_CATEGORY)
    setDescription('')
    setFormImages([])
    setCompressionNote('')
  }

  function handleStartEdit(product) {
    revokeNewPreviews(formImagesRef.current)
    const existingUrls = []
    if (Array.isArray(product.images)) {
      for (const url of product.images) {
        if (typeof url === 'string' && url.trim() && !existingUrls.includes(url)) {
          existingUrls.push(url)
        }
      }
    }
    if (
      typeof product.image_url === 'string' &&
      product.image_url.trim() &&
      !existingUrls.includes(product.image_url)
    ) {
      existingUrls.unshift(product.image_url)
    }

    const mappedImages = existingUrls.slice(0, MAX_PRODUCT_IMAGES).map((url, idx) => ({
      id: `existing-${product.id}-${idx}`,
      kind: 'existing',
      url,
      previewUrl: url,
    }))

    setEditingProduct(product)
    setName(product.name || '')
    setPrice(String(product.price ?? ''))
    setCategory(product.category || '')
    setDescription(product.description || '')
    setFormImages(mappedImages)
    setFormFeedback({ type: '', message: '' })
    updateImageNote(mappedImages)
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleCancelEdit() {
    resetFormFields()
    setFormFeedback({ type: '', message: '' })
  }

  function handleImageSelect(e) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setFormImages((prev) => {
      const remainingSlots = MAX_PRODUCT_IMAGES - prev.length
      if (remainingSlots <= 0) {
        setCompressionNote(`Máximo ${MAX_PRODUCT_IMAGES} fotos por producto.`)
        return prev
      }

      const accepted = files.slice(0, remainingSlots).map((file, idx) => ({
        id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        kind: 'new',
        file,
        previewUrl: URL.createObjectURL(file),
      }))

      const nextList = [...prev, ...accepted]
      const capWarning =
        files.length > remainingSlots
          ? ` (límite de ${MAX_PRODUCT_IMAGES} fotos)`
          : ''

      updateImageNote(nextList, capWarning)
      return nextList
    })

    // Allow re-selecting the same file name later
    e.target.value = ''
  }

  function handleRemoveFormImage(imageId) {
    setFormImages((prev) => {
      const target = prev.find((item) => item.id === imageId)
      if (target?.kind === 'new') URL.revokeObjectURL(target.previewUrl)
      const next = prev.filter((item) => item.id !== imageId)
      updateImageNote(next)
      return next
    })
  }

  async function handleSubmitProduct(e) {
    e.preventDefault()
    setFormFeedback({ type: '', message: '' })

    const parsedPrice = Number.parseFloat(price)
    if (!name.trim() || !category.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormFeedback({
        type: 'error',
        message: 'Completa el nombre, una categoría y un precio válido en USD.',
      })
      return
    }

    if (formImages.length === 0) {
      setFormFeedback({
        type: 'error',
        message: 'El producto debe tener al menos una foto.',
      })
      return
    }

    setSubmitting(true)
    try {
      const client = requireSupabase()

      const safeSlug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40)

      const timestamp = Date.now()
      const finalUrls = []
      let totalCompressedBytes = 0
      let newUploadsCount = 0

      for (let i = 0; i < formImages.length; i += 1) {
        const entry = formImages[i]
        if (entry.kind === 'existing') {
          finalUrls.push(entry.url)
          continue
        }

        const compressedBlob = await imageCompression(entry.file, {
          maxSizeMB: 0.6,
          maxWidthOrHeight: 800,
          useWebWorker: true,
          fileType: 'image/webp',
        })

        totalCompressedBytes += compressedBlob.size
        newUploadsCount += 1

        const fileName = `${timestamp}-${i + 1}-${safeSlug || 'producto'}.webp`
        const filePath = `catalog/${fileName}`

        const { error: uploadError } = await client.storage
          .from(PRODUCTS_BUCKET)
          .upload(filePath, compressedBlob, {
            contentType: 'image/webp',
            cacheControl: '3600',
            upsert: false,
          })

        if (uploadError) throw uploadError

        const { data: publicData } = client.storage
          .from(PRODUCTS_BUCKET)
          .getPublicUrl(filePath)

        finalUrls.push(publicData.publicUrl)
      }

      const payload = {
        name: name.trim(),
        price: Number(parsedPrice.toFixed(2)),
        category: category.trim(),
        description: description.trim(),
        image_url: finalUrls[0],
        images: finalUrls,
      }

      if (editingProduct) {
        const { error: updateError } = await client
          .from('products')
          .update(payload)
          .eq('id', editingProduct.id)

        if (updateError) throw updateError

        // Remove old images that were deleted during editing
        const previousUrls = [
          editingProduct.image_url,
          ...(Array.isArray(editingProduct.images) ? editingProduct.images : []),
        ]
        const removedPaths = Array.from(
          new Set(
            previousUrls
              .filter((url) => typeof url === 'string' && !finalUrls.includes(url))
              .map(extractStoragePathFromPublicUrl)
              .filter(Boolean)
          )
        )
        if (removedPaths.length > 0) {
          await client.storage.from(PRODUCTS_BUCKET).remove(removedPaths)
        }

        const extraNote =
          newUploadsCount > 0
            ? ` (${newUploadsCount} nueva${newUploadsCount === 1 ? '' : 's'} comprimida${
                newUploadsCount === 1 ? '' : 's'
              } a ${(totalCompressedBytes / 1024).toFixed(0)} KB WebP)`
            : ''

        resetFormFields()
        setFormFeedback({
          type: 'success',
          message: `Producto actualizado correctamente${extraNote}.`,
        })
      } else {
        const { error: insertError } = await client.from('products').insert({
          ...payload,
          in_stock: true,
        })

        if (insertError) throw insertError

        const compressedKb = (totalCompressedBytes / 1024).toFixed(0)
        resetFormFields()
        setFormFeedback({
          type: 'success',
          message: `Producto publicado con ${finalUrls.length} ${
            finalUrls.length === 1 ? 'imagen WebP' : 'imágenes WebP'
          } (${compressedKb} KB en total).`,
        })
      }

      await fetchProducts()
    } catch (err) {
      setFormFeedback({
        type: 'error',
        message: err.message || 'Ocurrió un error al guardar el producto.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSavePrice(productId) {
    const raw = priceDrafts[productId]
    const parsed = Number.parseFloat(raw)
    if (!Number.isFinite(parsed) || parsed < 0) return

    setSavingPriceId(productId)
    setListError('')
    try {
      const client = requireSupabase()
      const rounded = Number(parsed.toFixed(2))
      const { error } = await client
        .from('products')
        .update({ price: rounded })
        .eq('id', productId)

      if (error) throw error

      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, price: rounded } : p))
      )
      setPriceDrafts((prev) => ({ ...prev, [productId]: String(rounded) }))
      setSavedPriceId(productId)
      setTimeout(() => {
        setSavedPriceId((current) => (current === productId ? null : current))
      }, 2000)
    } catch (err) {
      setListError(err.message || 'No se pudo actualizar el precio.')
    } finally {
      setSavingPriceId(null)
    }
  }

  async function handleToggleStock(product) {
    const currentInStock = product.in_stock !== false
    const nextInStock = !currentInStock
    setTogglingStockId(product.id)
    setListError('')

    try {
      const client = requireSupabase()
      const { error } = await client
        .from('products')
        .update({ in_stock: nextInStock })
        .eq('id', product.id)

      if (error) throw error

      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextInStock } : p))
      )
    } catch (err) {
      setListError(err.message || 'No se pudo actualizar la disponibilidad.')
    } finally {
      setTogglingStockId(null)
    }
  }

  async function handleToggleFeatured(product) {
    const nextFeatured = product.is_featured !== true
    setTogglingFeaturedId(product.id)
    setListError('')

    try {
      const client = requireSupabase()
      const { data, error } = await client
        .from('products')
        .update({ is_featured: nextFeatured })
        .eq('id', product.id)
        .select()
        .single()

      if (error) throw error

      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data || { ...p, is_featured: nextFeatured } : p))
      )
    } catch (err) {
      setListError(err.message || 'No se pudo actualizar el estado destacado.')
    } finally {
      setTogglingFeaturedId(null)
    }
  }

  async function handleDeleteProduct(product) {
    setDeletingId(product.id)
    setListError('')
    try {
      const client = requireSupabase()
      const { error } = await client.from('products').delete().eq('id', product.id)
      if (error) throw error

      const allUrls = [
        product.image_url,
        ...(Array.isArray(product.images) ? product.images : []),
      ]
      const storagePaths = Array.from(
        new Set(allUrls.map(extractStoragePathFromPublicUrl).filter(Boolean))
      )
      if (storagePaths.length > 0) {
        await client.storage.from(PRODUCTS_BUCKET).remove(storagePaths)
      }

      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      if (editingProduct?.id === product.id) {
        handleCancelEdit()
      }
      setConfirmDeleteId(null)
    } catch (err) {
      setListError(err.message || 'No se pudo eliminar el producto.')
    } finally {
      setDeletingId(null)
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F8FAFC] px-4 py-16">
        <div className="w-full max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0A2540]">Supabase no configurado</h1>
          <p className="mt-2 text-sm text-slate-600">
            Configura <code className="text-[#00A8E8]">VITE_SUPABASE_URL</code> y{' '}
            <code className="text-[#00A8E8]">VITE_SUPABASE_ANON_KEY</code> en tu archivo{' '}
            <code className="text-[#00A8E8]">.env</code> para habilitar el Panel Administrativo.
          </p>
        </div>
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F8FAFC] py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#00A8E8]" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F8FAFC] px-4 py-14">
        <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-8 shadow-lg shadow-slate-200/60">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A2540] text-[#00A8E8]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#0A2540]">Panel Administrativo</h1>
              <p className="text-xs font-medium text-slate-500">
                {STORE_INFO.name} ({STORE_INFO.handle})
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                Correo electrónico
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@tienda.com"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Contraseña
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A2540] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#00A8E8] disabled:opacity-60"
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Iniciando sesión...</span>
                </>
              ) : (
                <span>Ingresar al Panel</span>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const isOwner = (session.user?.email || '').trim().toLowerCase() === OWNER_EMAIL

  return (
    <div className="flex-1 bg-[#F8FAFC]">
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#00A8E8]">
              Administración de Catálogo
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-[#0A2540] sm:text-3xl">
              Panel {STORE_INFO.name}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Conectado como{' '}
              <span className="font-semibold text-[#0A2540]">{session.user?.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isOwner && (
              <button
                type="button"
                onClick={openPasswordModal}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0A2540] shadow-2xs transition hover:border-[#00A8E8] hover:text-[#00A8E8]"
              >
                <KeyRound className="h-4 w-4 text-[#00A8E8]" />
                <span>Cambiar clave</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0A2540] shadow-2xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Upload / Edit Form */}
          <section ref={formSectionRef} className="lg:col-span-5">
            <div
              className={`rounded-3xl border bg-white p-6 shadow-xs transition ${
                editingProduct
                  ? 'border-[#00A8E8] ring-2 ring-[#00A8E8]/15'
                  : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {editingProduct ? (
                    <Pencil className="h-5 w-5 text-[#00A8E8]" />
                  ) : (
                    <PlusCircle className="h-5 w-5 text-[#00A8E8]" />
                  )}
                  <h2 className="text-lg font-bold text-[#0A2540]">
                    {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
                  </h2>
                </div>
                {editingProduct && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0A2540]"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {editingProduct
                  ? 'Modifica los datos o ajusta las fotos (las nuevas se comprimen a WebP máx. 800px).'
                  : `Sube hasta ${MAX_PRODUCT_IMAGES} fotos por producto. Cada imagen se comprime a WebP (máx. 800px) en `}
                {!editingProduct && (
                  <code className="font-semibold text-[#00A8E8]">{PRODUCTS_BUCKET}</code>
                )}
                {!editingProduct && '.'}
              </p>

              <form onSubmit={handleSubmitProduct} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700">
                    Nombre del producto *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Router Wi-Fi 6 Dual Band"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="prod-price"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Precio USD *
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="49.99"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prod-category"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Categoría *
                    </label>
                    <input
                      id="prod-category"
                      type="text"
                      required
                      list="existing-categories"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Ej. Redes, Audio..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                    />
                    <datalist id="existing-categories">
                      {existingCategories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label htmlFor="prod-desc" className="block text-xs font-semibold text-slate-700">
                    Descripción
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Especificaciones principales, garantía, compatibilidad..."
                    className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Fotos del producto * ({formImages.length}/{MAX_PRODUCT_IMAGES})
                    </label>
                    {formImages.length > 0 && (
                      <span className="text-[11px] font-medium text-[#00A8E8]">
                        La primera será la portada
                      </span>
                    )}
                  </div>

                  {formImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {formImages.map((img, idx) => (
                        <div
                          key={img.id}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]"
                        >
                          <img
                            src={img.previewUrl}
                            alt={`Foto ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 rounded bg-[#0A2540]/85 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              Portada
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveFormImage(img.id)}
                            aria-label={`Quitar foto ${idx + 1}`}
                            className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {formImages.length < MAX_PRODUCT_IMAGES && (
                    <label
                      htmlFor="prod-image"
                      className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4 text-center transition hover:border-[#00A8E8] hover:bg-[#00A8E8]/5"
                    >
                      <ImagePlus className="h-6 w-6 text-[#00A8E8]" />
                      <span className="mt-1.5 text-xs font-semibold text-[#0A2540]">
                        {formImages.length === 0
                          ? `Seleccionar hasta ${MAX_PRODUCT_IMAGES} fotos`
                          : 'Agregar más fotos'}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        PNG, JPG o WebP — compresión automática a 800px WebP
                      </span>
                      <input
                        id="prod-image"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageSelect}
                        className="sr-only"
                      />
                    </label>
                  )}

                  {compressionNote && (
                    <p className="mt-1.5 text-[11px] text-slate-500">{compressionNote}</p>
                  )}
                </div>

                {formFeedback.message && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      formFeedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {formFeedback.message}
                  </div>
                )}

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0A2540] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#00A8E8] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {editingProduct ? 'Guardando cambios...' : 'Comprimiendo y subiendo...'}
                        </span>
                      </>
                    ) : editingProduct ? (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Actualizar Producto</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="h-4 w-4" />
                        <span>Publicar Producto</span>
                      </>
                    )}
                  </button>

                  {editingProduct && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleCancelEdit}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 disabled:opacity-60"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>
              </form>
            </div>
          </section>

          {/* Product Management Table/List */}
          <section className="lg:col-span-7">
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0A2540]">
                    Inventario Publicado ({products.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Cambia disponibilidad, edita precios en USD o elimina productos.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyFeatured((prev) => !prev)
                      setVisibleCount(ADMIN_PAGE_SIZE)
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      onlyFeatured
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        onlyFeatured ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                      }`}
                    />
                    <span>Solo Destacados</span>
                  </button>
                  <input
                    type="search"
                    value={adminSearch}
                    onChange={(e) => {
                      setAdminSearch(e.target.value)
                      setVisibleCount(ADMIN_PAGE_SIZE)
                    }}
                    placeholder="Filtrar inventario..."
                    className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={fetchProducts}
                    disabled={loadingProducts}
                    className="rounded-full border border-slate-200 bg-white p-2 text-[#0A2540] transition hover:border-[#00A8E8] hover:text-[#00A8E8]"
                    aria-label="Recargar productos"
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingProducts ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {listError && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {listError}
                </div>
              )}

              <div className="mt-5 space-y-3">
                {loadingProducts ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-7 w-7 animate-spin text-[#00A8E8]" />
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] py-12 text-center">
                    <Package className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      {products.length === 0
                        ? 'Aún no hay productos cargados en Supabase.'
                        : 'Ningún producto coincide con tu filtro.'}
                    </p>
                  </div>
                ) : (
                  <>
                    {visibleProducts.map((product) => {
                    const draftValue = priceDrafts[product.id] ?? String(product.price ?? '')
                    const hasPriceChanged =
                      Number.parseFloat(draftValue) !== Number(product.price)
                    const isConfirmingDelete = confirmDeleteId === product.id
                    const isEditingThis = editingProduct?.id === product.id
                    const isInStock = product.in_stock !== false
                    const photoCount = Array.isArray(product.images) ? product.images.length : 0

                    return (
                      <div
                        key={product.id}
                        className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                          isEditingThis
                            ? 'border-[#00A8E8] bg-[#00A8E8]/5'
                            : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className={`h-full w-full object-contain ${
                                  !isInStock ? 'opacity-50 grayscale' : ''
                                }`}
                              />
                            ) : (
                              <Package className="h-5 w-5 text-slate-300" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-block rounded-full bg-[#00A8E8]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#00A8E8]">
                                {product.category}
                              </span>
                              {photoCount > 1 && (
                                <span className="inline-block rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {photoCount} fotos
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 truncate text-sm font-bold text-[#0A2540]">
                              {product.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Actual: {formatUSD(product.price)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          {/* One-click Destacado / Fijar portada */}
                          <button
                            type="button"
                            disabled={togglingFeaturedId === product.id}
                            onClick={() => handleToggleFeatured(product)}
                            aria-label={
                              product.is_featured
                                ? `Quitar destacado de ${product.name}`
                                : `Destacar ${product.name}`
                            }
                            title={
                              product.is_featured
                                ? 'Quitar de destacados en portada'
                                : 'Fijar como producto destacado en portada'
                            }
                            className={`rounded-lg border p-1.5 transition disabled:opacity-60 ${
                              product.is_featured
                                ? 'border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-amber-300 hover:text-amber-500'
                            }`}
                          >
                            {togglingFeaturedId === product.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                            ) : (
                              <Star
                                className={`h-4 w-4 ${
                                  product.is_featured ? 'fill-amber-400 text-amber-500' : ''
                                }`}
                              />
                            )}
                          </button>

                          {/* One-click Disponible / Agotado Switch */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isInStock}
                            disabled={togglingStockId === product.id}
                            onClick={() => handleToggleStock(product)}
                            title={
                              isInStock
                                ? 'Marcar como Agotado'
                                : 'Marcar como Disponible'
                            }
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition disabled:opacity-60 ${
                              isInStock
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {togglingStockId === product.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  isInStock ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                            )}
                            <span>{isInStock ? 'Disponible' : 'Agotado'}</span>
                          </button>

                          {/* Price Edit */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-500">$</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              aria-label={`Precio USD de ${product.name}`}
                              value={draftValue}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [product.id]: e.target.value,
                                }))
                              }
                              className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-[#0A2540] focus:border-[#00A8E8] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingPriceId === product.id || !hasPriceChanged}
                              onClick={() => handleSavePrice(product.id)}
                              title="Guardar precio"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0A2540] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#00A8E8] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {savingPriceId === product.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : savedPriceId === product.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-300" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              <span>{savedPriceId === product.id ? 'OK' : 'Guardar'}</span>
                            </button>
                          </div>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(product)}
                            aria-label={`Editar ${product.name}`}
                            title="Editar producto completo"
                            className={`rounded-lg border p-1.5 transition ${
                              isEditingThis
                                ? 'border-[#00A8E8] bg-[#00A8E8] text-white'
                                : 'border-slate-200 bg-white text-slate-500 hover:border-[#00A8E8] hover:text-[#00A8E8]'
                            }`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          {/* Delete */}
                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === product.id}
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-60"
                              >
                                {deletingId === product.id ? 'Eliminando...' : 'Confirmar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Eliminar ${product.name}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                    })}

                    {visibleProducts.length < filteredProducts.length && (
                      <div className="pt-3 text-center">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((prev) => prev + ADMIN_PAGE_SIZE)}
                          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-[#0A2540] shadow-xs transition hover:border-[#00A8E8] hover:text-[#00A8E8]"
                        >
                          <span>Cargar más</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {visibleProducts.length} de {filteredProducts.length}
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {isOwner && isPasswordModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Cambiar contraseña"
          onClick={() => {
            if (!updatingPassword) setIsPasswordModalOpen(false)
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00A8E8]/10 text-[#00A8E8]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0A2540]">Cambiar contraseña</h2>
                  <p className="text-xs text-slate-500">{OWNER_EMAIL}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={updatingPassword}
                onClick={() => setIsPasswordModalOpen(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0A2540]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nueva contraseña
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Confirmar contraseña
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                />
              </div>

              {passwordError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={updatingPassword}
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updatingPassword}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00A8E8] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0090C7] disabled:opacity-60"
                >
                  {updatingPassword ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>Guardar clave</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
