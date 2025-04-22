import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type SubmitHandler, useForm } from "react-hook-form"
import {
    Button,
    DialogActionTrigger,
    DialogTitle,
    Input,
    Text,
    VStack,
    Box,
    Spinner,
} from "@chakra-ui/react"
import { useState } from "react"
import { FaPlus } from "react-icons/fa"
import { useDropzone } from "react-dropzone"

import {
    type WorksUploadWorkData,
    type PaginatedResponse_TagPublic_,
    TagsService,
    WorksService,
} from "@/client"
import type { ApiError } from "@/client/core/ApiError"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogRoot,
    DialogTrigger,
} from "../ui/dialog"
import { Field } from "../ui/field"
import { Checkbox } from "../ui/checkbox"

const AddWork = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [selectedTags, setSelectedTags] = useState<string[]>([])
    const queryClient = useQueryClient()
    const { showSuccessToast } = useCustomToast()

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isValid, isSubmitting },
    } = useForm<WorksUploadWorkData>({
        mode: "onBlur",
        criteriaMode: "all",
        defaultValues: {
            title: "",
            description: "",
            formData: { file: undefined as any, tag_ids: [] },
        },
    })

    // 1) Fetch tags list
    const { data: tagsData, isLoading: tagsLoading } = useQuery<
        PaginatedResponse_TagPublic_
    >({
        queryKey: ["tags", { page: 1, pageSize: 100 }],
        queryFn: () => TagsService.readTags({ page: 1, pageSize: 100 }),
    })

    const toggleTag = (tagId: string) => {
        setSelectedTags((prev) =>
            prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
        )
    }

    // 2) Dropzone
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: { "image/*": [] },
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) {
                setValue(
                    "formData",
                    {
                        file: acceptedFiles[0],
                        tag_ids: selectedTags,
                    },
                    { shouldValidate: true }
                )
            }
        },
    })

    // 3) Mutation
    const mutation = useMutation({
        mutationFn: (data: WorksUploadWorkData) =>
            WorksService.uploadWork(data),
        onSuccess: () => {
            showSuccessToast("Work created successfully.")
            reset()
            setSelectedTags([])
            setIsOpen(false)
        },
        onError: (err: ApiError) => {
            handleError(err)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["items"] })
        },
    })

    const onSubmit: SubmitHandler<WorksUploadWorkData> = (data) => {
        if (!data.formData?.file) return
        // ensure tag_ids is up to date
        const formData = {
            ...data.formData,
            tag_ids: selectedTags,
        }
        mutation.mutate({ ...data, formData })
    }

    const uploadedFile = watch("formData")?.file as File | undefined

    return (
        <DialogRoot
            size={{ base: "xs", md: "md" }}
            placement="center"
            open={isOpen}
            onOpenChange={({ open }) => setIsOpen(open)}
        >
            <DialogTrigger asChild>
                <Button value="add-item" my={4}>
                    <FaPlus fontSize="16px" /> Add Work
                </Button>
            </DialogTrigger>

            <DialogContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <DialogHeader>
                        <DialogTitle>Add Work</DialogTitle>
                    </DialogHeader>
                    <DialogBody>
                        <Text mb={4}>Fill in the details to add a new work.</Text>
                        <VStack gap={4}>
                            <Field
                                required
                                invalid={!!errors.title}
                                errorText={errors.title?.message}
                                label="Title"
                            >
                                <Input
                                    id="title"
                                    placeholder="Title"
                                    {...register("title", {
                                        required: "Title is required.",
                                    })}
                                />
                            </Field>

                            <Field
                                invalid={!!errors.description}
                                errorText={errors.description?.message}
                                label="Description"
                            >
                                <Input
                                    id="description"
                                    placeholder="Description"
                                    {...register("description")}
                                />
                            </Field>

                            <Field
                                required
                                invalid={!!errors.formData}
                                errorText={
                                    errors.formData ? "An image file is required." : ""
                                }
                                label="Image"
                            >
                                <Box
                                    {...getRootProps()}
                                    border="2px dashed"
                                    borderColor="gray.300"
                                    p={4}
                                    textAlign="center"
                                    cursor="pointer"
                                >
                                    <input {...getInputProps()} />
                                    {isDragActive ? (
                                        <Text>Drop the image here…</Text>
                                    ) : uploadedFile ? (
                                        <Text>{uploadedFile.name}</Text>
                                    ) : (
                                        <Text>
                                            Drag & drop an image here, or click to select one.
                                        </Text>
                                    )}
                                </Box>
                            </Field>

                            <Field label="Tags">
                                {tagsLoading ? (
                                    <Spinner />
                                ) : (
                                    <Box
                                        border="1px solid"
                                        borderColor="gray.200"
                                        borderRadius="md"
                                        maxH="150px"
                                        overflowY="auto"
                                        p={2}
                                        w="100%"
                                    >
                                        {tagsData?.items.map((tag) => (
                                            <Checkbox
                                                key={tag.id}
                                                checked={selectedTags.includes(tag.id)}
                                                onChange={() => toggleTag(tag.id)}
                                                mb={1}
                                            >
                                                {tag.name}
                                            </Checkbox>
                                        ))}
                                    </Box>
                                )}
                            </Field>
                        </VStack>
                    </DialogBody>

                    <DialogFooter gap={2}>
                        <DialogActionTrigger asChild>
                            <Button
                                variant="subtle"
                                colorScheme="gray"
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        </DialogActionTrigger>
                        <Button
                            variant="solid"
                            type="submit"
                            disabled={!isValid || isSubmitting}
                            loading={isSubmitting}
                        >
                            Save
                        </Button>
                    </DialogFooter>
                </form>
                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    )
}

export default AddWork
